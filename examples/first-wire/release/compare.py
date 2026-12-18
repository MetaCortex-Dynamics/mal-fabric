#!/usr/bin/env python3
"""Measure the first occupied interval in Icarus VCDs (no dependencies)."""
from pathlib import Path
import sys

def interval(p):
    keys={}
    changes=[]
    rising_edges=[]
    raw=p.read_text().splitlines()
    for row in raw:
        if row.startswith('$var'):
            fields=row.split()
            if fields[4] in ('clk','ready'): keys[fields[3]]=fields[4]
        elif row.startswith('#'): time=int(row[1:])
        elif row and row[0] in '01' and row[1:] in keys:
            name=keys[row[1:]]
            if name=='clk' and row[0]=='1': rising_edges.append(time)
            if name=='ready' and (not changes or row[0]!=changes[-1][1]):
                changes.append((time,row[0]))
    if len(changes)<3 or [value for _,value in changes[:3]]!=['1','0','1']:
        raise ValueError(f'{p}: missing first occupied interval')
    start,end=changes[1][0],changes[2][0]
    return rising_edges.index(end)-rising_edges.index(start)

if __name__=='__main__':
    root=Path(sys.argv[1] if len(sys.argv)>1 else 'evidence')
    results={}
    for role in ['worker','both']:
        results[role]=interval(root/role/'trace.vcd')
        print(role,results[role],'cycles busy')
    print('Additional waiting with audit reader:',results['both']-results['worker'],'cycles')
