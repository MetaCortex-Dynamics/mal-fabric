"""Little-endian words, padded with RV32I NOPs."""
from pathlib import Path
import struct
b=Path('build/firmware.bin').read_bytes()
if not (0<len(b)<=1024 and len(b)%4==0):
    raise ValueError('invalid ROM image')
b+=bytes.fromhex('13000000')*((1024-len(b))//4)
Path('build/firmware.hex').write_text(''.join('%08x\n'%v for (v,) in struct.iter_unpack('<I',b)))
