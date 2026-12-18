# Contributing to First Wire

## Report a reproduction

Run `python3 verify.py` in `examples/first-wire`. To measure newly generated traces, run `python3 verify.py simulate` there as well. Copy the report below into a GitHub issue or a comment on the pull request. Include only public examples and remove local usernames and machine paths.

```text
First Wire v0.1.0 or Git commit
Operating system and Python version
Icarus and Yosys versions, if used
Exact command
Supplied traces or fresh simulation
Worker-only busy clocks
Worker + audit busy clocks
Expected and observed behavior
First differing cycle, signal and value, if any
```

## Try a firmware change

Keep the published files intact. Starting in `examples/first-wire`, make a separate working copy. The example uses bare-metal RISC-V GCC and binutils with RV32I support. The [toolchain notes](release/README.md#build-and-prove) describe the `CROSS` prefix.

```sh
python3 -c "import shutil; shutil.copytree('release', 'experiment', ignore=shutil.ignore_patterns('build', '__pycache__'))"
cd experiment
python3 run.py --rebuild-fw
python3 compare.py build
```

Record the printed ROM digest and both intervals before editing. In `fw/demo.c`, move the audit read ahead of the duplicate worker read for the first post. Update the expected status for the new order. Keep a check for the missing audit copy at check 6 because the runner expects that specific failure from the broken mailbox. Keep the duplicate-read check too.

Run the same two commands again. Omitting `--rebuild-fw` selects the reference ROM and leaves your C edit out of the simulation. Report the two sets of intervals, compiler version and ROM digests. Explain which pending bit changed and when.

## Propose a change

Start with a passing baseline and include the smallest change that demonstrates your claim. For changes to hardware behavior, include a case that fails before the fix and passes after it. Separate results measured in RTL from results measured on a board. Keep generated builds, bitstreams and private traces out of the pull request. Preserve the third-party notices and the archived v0.1.0 evidence.
