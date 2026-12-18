# FabricSpec First Wire

One RISC-V core reads the same mailbox address twice. Can the mailbox accept a new word if a second reader still needs the first one?

Connect an audit reader and watch the answer change in RTL simulation. The same PicoRV32 firmware runs in both cases. You can inspect the traces with Python alone.

[Download v0.1.0 from Zenodo](https://doi.org/10.5281/zenodo.25366698) · [Read the walkthrough](https://metacortexdynamics.substack.com/p/one-wire-kept-a-risc-v-mailbox-busy) · [Report a reproduction](CONTRIBUTING.md)

## Run the example

From the repository root, use Python 3.11 or newer. No Python packages, compiler or board are required for this first check.

```sh
cd examples/first-wire
python3 verify.py
```

This checks the release files, regenerates all three graphs and reader masks, then measures the **supplied** waveforms. If you downloaded the standalone Zenodo ZIP, run `python3 run.py --static` and `python3 compare.py` inside the extracted folder instead.

| Wiring | Reader mask | First busy interval | Read that releases the word |
| --- | --- | ---: | --- |
| Worker | `01` | 66 clocks | Worker at 1,465 ns |
| Worker and audit | `11` | 153 clocks | Audit at 2,335 ns |

![At 805 ns both mailboxes become busy. The worker-only mailbox is ready at 1,465 ns. With audit connected the second worker read at 1,765 ns leaves the mailbox busy until 2,335 ns.](docs/timing.png)

In the [two-reader log](release/evidence/both/soc.log), look at cycles 176 and 233. The pending mask before both reads is `10`. The worker has taken its copy. Reading its address again leaves the audit bit set.

## Generate fresh traces

On Debian or Ubuntu with Python 3.11 or newer, install Icarus Verilog with `sudo apt install iverilog`. For the optional one-step proof, also install Yosys with `sudo apt install yosys`. The reference run used Icarus Verilog 12.0 and Yosys 0.52.

From `examples/first-wire`, choose one command.

| Command | What it checks |
| --- | --- |
| `python3 verify.py simulate` | Runs Icarus and vvp for all three reader masks, boots the included ROM and compares freshly measured intervals with the reference |
| `python3 verify.py prove` | Runs the simulations and checks the one-clock mailbox contract with Yosys SAT |

Both modes also test a deliberately broken mailbox that releases a word on the first read. The firmware must catch it at check 6. The proof mode must also produce a counterexample. The verifier uses a temporary directory so an old build cannot supply the result.

## Change one connection

To keep the generated files for inspection, run these commands from `examples/first-wire`.

```sh
cd release
python3 run.py --readers worker
python3 run.py --readers both
python3 compare.py build
```

Compare `build/worker/routes.vh` and `build/both/routes.vh`. The [adapter](release/first_edit.py) converts the added route to one mask bit. The [mailbox RTL](release/rtl/mailbox.v) decides when that bit clears. In GTKWave open `build/both/trace.vcd` and inspect `ready`, `pending` and `take` in the `box0` scope.

**Try a prediction.** What happens if the audit read comes before the worker's second read? The [contribution guide](CONTRIBUTING.md) explains how to rebuild the firmware and report what you saw.

The 87 extra clocks depend on this firmware's read schedule. The simulation exercises one core and two logical readers. Physical board behavior and eventual service remain open.

## Source and evidence

The [release directory](release/) contains the files extracted from the [v0.1.0 archive](https://doi.org/10.5281/zenodo.25366698). Its [technical guide](release/README.md) covers the address map, toolchain and Tang Nano 20K build. The repository adds this guide, a verifier and the waveform illustration.

Archive SHA-256 `8196d0abe1dcab0d427032f2288f35ab510f75e221c2874e90b02aeeaf2a4a58`

Original example code uses [Apache-2.0](release/LICENSE). The [PicoRV32 source](release/vendor/picorv32.v) retains its own permission notice. See the [source and license notes](release/README.md#source-and-licenses).
