OUTPUT_ARCH(riscv)
ENTRY(_start)
MEMORY { ROM (rx) : ORIGIN = 0, LENGTH = 1024 }
SECTIONS {
    .text : { KEEP(*(.start)) *(.text*) } > ROM
    .forbidden : { *(.rodata*) *(.srodata*) *(.data*) *(.sdata*) *(.bss*) *(.sbss*) } > ROM
    ASSERT(SIZEOF(.forbidden)==0, "ROM-only demo cannot use data")
    /DISCARD/ : { *(.comment) *(.riscv.attributes) *(.eh_frame*) }
}
