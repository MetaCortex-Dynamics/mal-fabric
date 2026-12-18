# FabricSpec First Wire

**FPGA + RISC-V developer preview · v0.1.0**

Can the same RISC-V program observe a different hardware contract after one graph edit? Connect an audit reader to a one-word mailbox. Watch the worker read twice. The mailbox must hold the word until the audit reader takes it.

In the reference RTL simulation, the worker-only mailbox stayed busy for 66 clock periods. Adding the audit reader made that 153. The extra 87 periods come from when this firmware reads the second endpoint. Change the sequence and the interval can change.

## Start with the tools you have

Run inside the unpacked folder. Python 3.11 or later and the standard library are sufficient for the first two commands. All source inputs are included. No vendor IDE, board, Python packages, network or cloud account are needed for simulation once Icarus Verilog is installed.

```sh
python3 run.py --static
python3 compare.py
```

The first command regenerates the three canonical programs and their RTL include files. The second reads the included simulation waveforms. For a fresh hardware simulation install Icarus Verilog with vvp and run

```sh
python3 run.py
python3 compare.py build
```

The runner uses a checked-in RV32I ROM image, simulates the mailbox and then boots the firmware in PicoRV32 RTL. It checks the returned signature, the number of posts and takes, the pins and the end state. It also runs a broken mailbox as a negative control. The expected failure is written to build/both/mutant.log. The final summary is build/results.json. Use a clean build directory between experiments if comparing files across different command selections.

### Make one change

```sh
python3 run.py --readers worker
python3 run.py --readers both
diff -u build/worker/routes.vh build/both/routes.vh
python3 compare.py build
```

The only generated logic difference is a reader mask changing from 01 to 11. The firmware is identical. View build/both/trace.vcd in GTKWave. Inspect post, ready, pending, take, rejected and word_out in the box0 scope.

| Connections | Pending on new post | FabricSpec digest prefix | Firmware result | RTL cases |
| --- | --- | --- | --- | --- |
| Worker | 01 | 8d92e5b51002 | 0x600d0001 | 16 |
| Audit | 10 | 4447563f804d | 0x600d0002 | 16 |
| Both | 11 | dd2cbea49c53 | 0x600d0003 | 32 |

**Experiment.** Change fw/demo.c so the duplicate worker read happens after the audit read. Rebuild. Update the expected status check to reflect the new sequence. Explain whether the first busy interval got longer or shorter. A second challenge is to connect a third reader and extend the mask, address map, firmware and proof together.

## Build and prove

| Command | Extra tools | What it does |
| --- | --- | --- |
| `python3 run.py --prove` | Yosys | Checks the mailbox transition for arbitrary state and input, then requires a counterexample for the release-on-first-read defect |
| `python3 run.py --rebuild-fw` | Bare-metal RISC-V GCC and binutils with RV32I support | Compiles freestanding C, writes the ROM, displays its identity and runs it on RTL |
| `python3 run.py --readers both --tang --prove --rebuild-fw` | All above, nextpnr-himbaechel with Gowin support, Apicula gowin_pack | Synthesizes and routes a complete Tang Nano 20K design, checks the 27 MHz constraint and writes build/both/demo.fs |
| `python3 run.py --tang` | Icarus, Yosys, nextpnr, Apicula | Builds all three images with the reference ROM |

The default GNU cross prefix is `riscv64-unknown-elf-`. Set CROSS to an equivalent prefix including its trailing hyphen. The executable name can contain 64 while the output is 32-bit. The runner uses -march=rv32i and -mabi=ilp32. Set NEXTPNR to the desired executable if needed. The default prefers nextpnr-himbaechel and falls back to yowasp-nextpnr-himbaechel-gowin.

Tested on Linux x86-64 with Python 3.12, Icarus Verilog 12.0, Yosys 0.52, GCC 14.2.0, GNU binutils 2.44, yowasp-nextpnr-himbaechel-gowin 0.11.1.0.post826 and Apycula 0.32. Compiler or tool changes can affect ROM bytes, timing and packing. Every route uses seed 1. No command here talks to a programmer.

## What is being compiled

first_edit.py uses the included public MaL Fabric V3.1 static kernel. Three THIS/WHEN cells occupy the source, worker and audit port roles. Two possible RESULT to VALUE connections specify the fan-out. For each configuration the script checks that a textual CONNECT, a visual WIRE projection and an edit sequence containing removal converge on the same normalized FabricSpec. It checks renaming separately. The visual projection is a data input to the same edit kernel. No GUI is required.

The hardware profile fixes the port bindings and emits a reader mask from the admitted routes. A reverse connection and an empty consumer set fail the profile. The Verilog implements retention, taking and refusal. This demonstrates a small explicit mapping from FabricSpec to hardware. It covers neither arbitrary operators nor the complete MaL execution system. It does not establish that graph structure alone defines all behavior.

## Hardware contract

One hart exercises two logical roles by reading two device addresses. The standalone mailbox also accepts simultaneous takes from separate hardware wires in the RTL tests. Reads have side effects. Treat these as device registers, outside normal cached memory. This miniature SoC uses a blocking in-order memory interface, a 1 KiB instruction ROM and no data RAM. Do not point the demonstration firmware at a different board's address space.

| Byte address | Access | Meaning |
| --- | --- | --- |
| 0x10000000 | Read | STATUS bits 1:0 pending, bit 2 ready, bit 3 rejected, bits 9:8 connected |
| 0x10000004 | Write | POST one 32-bit word. A busy write completes on the bus and sets rejected. The old word stays intact |
| 0x10000008 | Read | WORK returns the current word only if worker is owed. It clears only bit 0 |
| 0x1000000c | Read | AUDIT does the same for bit 1 |
| 0x10000010 | Write | RESULT is a self-test signature, 0x600d0000 OR mask on success and 0xbad00000 OR check number on failure |

Disconnected or duplicate reads return zero. A legitimate zero payload requires checking pending. The last payload remains in the register after release and is masked on empty reads. Reset clears the register. Only an accepted post or reset clears rejected. If a post and the final take coincide while occupied, the post is refused. When empty, a post opens fresh obligations and simultaneous takes cannot consume them. There is no order winner. A reader can stall the mailbox indefinitely. There is no timeout, cross-clock synchronization, authentication or stale-request identification across openings.

## Tang Nano 20K

The profile targets GW2AR-LV18QN88C8/I7 with GW2A-18C, clk on pin 4 and six active-low LEDs on pins 15–20. The board top uses an eight-clock startup shift register. LED indices 0 to 5 indicate pass, fault, worker connected, audit connected, bus error and processor trap respectively. In the two-reader simulation led[5:0] ends at 110010. The RTL test clock is 10 ns. The separate routing constraint is 27 MHz.

| Build | Final nextpnr estimate | 27 MHz requirement | Image packed |
| --- | ---: | --- | --- |
| Worker | 148.77 MHz | PASS | Yes |
| Audit | 143.37 MHz | PASS | Yes |
| Both | 139.65 MHz | PASS | Yes |

Only the last timing line in each route excerpt is the post-route estimate. The earlier numbers and utilization in that log are intermediate. evidence/results.json uses the final machine-readable timing report. gowin_pack fell back to uncompressed output on all three builds. The complete two-reader image rebuilt byte-identically here. No image was loaded onto a board. Bench behavior, electrical pin checks, power-up initialization and measured timing remain open. The board images are kept separate from this source kit.

## Evidence and limits

- `evidence/` contains the captured VCDs, canonical fabric bytes, RTL and CPU transcripts, proof logs, routing excerpts, packed image SHA-256 values and disassembly. `python3 compare.py` counts test clock edges between the first ready transitions. The shift from 1,465 to 2,335 ns belongs to this firmware in simulation.
- `sim/contract.v` and Yosys SAT compare all outputs after one rising edge with the preceding state and inputs. The proof covers arbitrary data and control values for each mask. It does not prove processor correctness, eventual service or equivalence of the placed circuit.
- The negative control releases both readers on any take. Firmware check 6 returns 0xbad00006. The SAT run finds a model for the violation. A missing negative witness fails the runner.
- `sha256sum -c SHA256SUMS` verifies the shipped files on Linux. The build directory is intentionally excluded.

## Source and licenses

Original example code is released under Apache-2.0. See LICENSE. The [static FabricSpec kernel](https://github.com/MetaCortex-Dynamics/mal-fabric/blob/f53ebb2964904c761322ca308cdaba5b145efaea/static_fabric_v0_1_0/kernel.py) comes from the Apache-2.0 MaL Fabric release. The unchanged [PicoRV32 source](https://github.com/YosysHQ/picorv32/blob/ef203c2b0a3fb793280f5114941416c425c5b461/picorv32.v) retains its own permission notice and copyright. Board references include [Sipeed](https://wiki.sipeed.com/hardware/en/tang/tang-nano-20k/nano-20k.html), [Apicula constraints](https://github.com/YosysHQ/apicula/blob/master/examples/tangnano20k.cst) and [Apicula's example flow](https://github.com/YosysHQ/apicula/blob/master/examples/Makefile). No repository update, upstream endorsement, hardware deployment or promotion is implied.
