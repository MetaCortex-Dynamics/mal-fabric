#!/usr/bin/env python3
"""Offline lab runner. Builds and simulates only. No USB or programmer access."""
import argparse, hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
sys.dont_write_bytecode=True
os.chdir(Path(__file__).resolve().parent)
from first_edit import base,check,emit,k,lower

MASK={'worker':1,'audit':2,'both':3}
RTL=['vendor/picorv32.v','rtl/mailbox.v','rtl/soc.v','rtl/top.v']
def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def run(argv,log=None,expected_failure=None):
    r=subprocess.run(argv,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
    if log: Path(log).write_text(r.stdout)
    if expected_failure:
        if not r.returncode or expected_failure not in r.stdout:
            raise RuntimeError(f'negative control did not fail as specified: {argv}\n{r.stdout[-800:]}')
    elif r.returncode: raise RuntimeError(f'{argv}\n{r.stdout[-1000:]}')
    return r.stdout

def integrity():
    for name,digest in [('vendor/kernel.py','8b983301dad795dd9c3f020970bad76017ef648ac0c71e3fb6fdef3d0e4347c0'),
                        ('vendor/picorv32.v','0836050971b3c6cdd28ac3b1e5719a67fb645161912bef1e472e63995ceb0622'),
                        ('fw/reference.hex','8df847d8f2e366d51c84a0d73a5c5a2a01ff8b67f027d60db8fc4fe88a197fb6')]:
        if sha(name)!=digest: raise ValueError('source mismatch '+name)
    empty=check(base(('u','v','w')))
    wrong=k.apply_edit(empty,k.ConnectEdit('w','RESULT','u','VALUE'))
    for bad in (empty, check(wrong)):
        try: lower(bad)
        except ValueError: continue
        raise RuntimeError('unsupported profile passed')
    print('PASS unsupported profiles refused (empty, reverse connection)')

def firmware(rebuild):
    if rebuild:
        prefix=os.getenv('CROSS','riscv64-unknown-elf-')
        run([prefix+'gcc','-Os','-march=rv32i','-mabi=ilp32','-ffreestanding','-nostdlib','-Wl,--build-id=none',
             '-Wl,-T,fw/rom.ld','fw/demo.c','-o','build/demo.elf'])
        run([prefix+'objcopy','-O','binary','build/demo.elf','build/firmware.bin'])
        run([prefix+'objdump','-d','build/demo.elf'],'build/disassembly.txt')
        run([sys.executable,'-B','fw/hex.py'])
    else: shutil.copyfile('fw/reference.hex','build/firmware.hex')
    digest=sha('build/firmware.hex')
    print('ROM',digest,'reference match' if digest==sha('fw/reference.hex') else 'different compiler output, testing regenerated ROM')
    return digest

def simulate(d,m,top,mutant=False):
    name='mutant' if mutant else top
    program=RTL.copy() if top=='soc' else ['rtl/mailbox.v']
    if mutant: program[1]=str(d/'fault.v')
    run(['iverilog','-g2012','-I'+str(d),'-s',top+'_tb','-o',d/name,*program,'sim/'+top+'_tb.v'])
    cmd=['vvp',d/name,'+expected='+str(m)]
    if top=='soc' and not mutant: cmd.append('+wave='+str(d/'trace.vcd'))
    output=run(cmd,d/(name+'.log'),'unexpected result=bad00006' if mutant else None)
    if mutant:
        print('PASS early release detected by firmware at check 6')
        return
    witness=next((line for line in output.splitlines() if line.startswith('PASS ')),None)
    if not witness: raise RuntimeError('no simulation witness')
    print(witness)
    return witness

def proof(d,m,mutant=False):
    src=str(d/'fault.v') if mutant else 'rtl/mailbox.v'
    command=(f'read_verilog -I{d} {src} sim/contract.v; chparam -set EXPECT {m} contract; '
             'prep -top contract -flatten; sat -seq 2 -prove-skip 1 -prove good 1 -verify')
    if mutant: command=command.removesuffix(' -verify')
    r=run(['yosys','-Q','-p',command],d/('mutant-proof.log' if mutant else 'proof.log'))
    if mutant and 'model found: FAIL!' not in r: raise RuntimeError('fault escaped proof')
    if not mutant and 'no model found: SUCCESS!' not in r: raise RuntimeError('missing proof result')
    print('PASS negative control found by SAT' if mutant else 'PASS one-step SAT contract')

def tang(d):
    run(['yosys','-Q','-p',f'read_verilog -I{d} '+ ' '.join(RTL)+
         f'; synth_gowin -family gw2a -top top -json {d}/synth.json; check -assert'],d/'synth.log')
    pnr=os.environ.get('NEXTPNR') or shutil.which('nextpnr-himbaechel') or 'yowasp-nextpnr-himbaechel-gowin'
    run([pnr,'--json',d/'synth.json','--write',d/'pnr.json','--device','GW2AR-LV18QN88C8/I7',
         '--vopt','family=GW2A-18C','--vopt','cst=boards/tang20k.cst','--freq','27','--seed','1',
         '--report',d/'timing.json'],d/'route.log')
    report=json.loads((d/'timing.json').read_text())
    clocks=report['fmax']
    if len(clocks)!=1 or not all(v['constraint']==27 and v['achieved']>=27 for v in clocks.values()):
        raise RuntimeError('missing or unmet clock constraint')
    run(['gowin_pack','-c','-d','GW2A-18C','-o',d/'demo.fs',d/'pnr.json'],d/'pack.log')
    print('PASS routed',clocks,'image',d/'demo.fs')
    return {'clocks':clocks,'packed_sha256':sha(d/'demo.fs'),'resources':{k:v['used'] for k,v in report['utilization'].items() if v['used']}}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--readers',default='all',choices=[*MASK,'all'])
    p.add_argument('--rebuild-fw',action='store_true',help='compile C with the RISC-V bare-metal GCC tools')
    p.add_argument('--prove',action='store_true',help='also run Yosys SAT')
    p.add_argument('--tang',action='store_true',help='also synthesize, place, route and pack a Tang Nano 20K image')
    p.add_argument('--static',action='store_true',help='Python-only canonical edit checks')
    args=p.parse_args()
    if args.static and (args.rebuild_fw or args.prove or args.tang): p.error('choose static or hardware checks')
    integrity()
    Path('build').mkdir(exist_ok=True)
    summary=Path('build/results.json')
    summary.unlink(missing_ok=True)
    fw=None if args.static else firmware(args.rebuild_fw)
    records={}
    for target in (MASK if args.readers=='all' else [args.readers]):
        d=Path('build')/target
        digest=emit(target,d)
        m=MASK[target]
        if f"READERS = 2'b{m:02b};" not in (d/'routes.vh').read_text(): raise ValueError('wrong mask')
        row=records[target]={'fabric':digest,'expected_mask':m}
        if args.static: continue
        row['rtl']=simulate(d,m,'mailbox')
        row['rv32i']=simulate(d,m,'soc')
        if args.prove:
            proof(d,m)
            row['one_step_sat']='PASS'
        if target=='both':
            src=Path('rtl/mailbox.v').read_text()
            needle='pending <= pending & ~take;'
            if src.count(needle)!=1: raise RuntimeError('mutation point changed')
            (d/'fault.v').write_text(src.replace(needle,'pending <= (|take) ? 0 : pending;'))
            simulate(d,m,'soc',True)
            row['negative']='bad00006'
            if args.prove:
                proof(d,m,True)
                row['negative_sat']='counterexample'
        if args.tang: row['tang']=tang(d)
    summary.write_text(json.dumps({'rom_hex_sha256':fw,'runs':records},indent=2,sort_keys=True)+'\n')

if __name__=='__main__':
    try: main()
    except FileNotFoundError as e: sys.exit(f'Missing tool or file: {e.filename}. See README.md for the selected path.')
