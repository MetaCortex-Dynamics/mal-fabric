// SPDX-License-Identifier: Apache-2.0
// No C runtime, stack or RAM. One in-order core with blocking MMIO.
typedef unsigned int u32;
#define MMIO(off) (*(volatile u32 *)(0x10000000u + (off)))
#define STATUS MMIO(0)
#define POST MMIO(4)
#define WORK MMIO(8)
#define AUDIT MMIO(12)
#define RESULT MMIO(16)
#define REQUIRE(cond,n) do { if (!(cond)) { RESULT = 0xbad00000u | (n); for (;;) {} } } while (0)

__attribute__((noreturn,section(".start"))) void _start(void) {
    const u32 sample = 0x51a7c0deu;
    u32 mask = (STATUS >> 8) & 3u;
    REQUIRE(mask && (STATUS & 15u)==4u,1);
    POST = sample;
    REQUIRE((STATUS & 15u)==mask,2);
    POST = 0xdeadbeefu;  // Must be refused before the first take
    REQUIRE((STATUS & 15u)==(mask|8u),3);
    REQUIRE(WORK == ((mask&1u) ? sample : 0u),4);
    REQUIRE(WORK == 0u,5);
    REQUIRE((STATUS & 15u)==((mask&2u) ? 10u : 12u),6);
    REQUIRE(AUDIT == ((mask&2u) ? sample : 0u),7);
    REQUIRE((STATUS & 15u)==12u,8);
    POST = sample;      // Equal content opens fresh obligations
    REQUIRE((STATUS & 15u)==mask,9);
    REQUIRE(AUDIT == ((mask&2u) ? sample : 0u),10);
    REQUIRE(WORK == ((mask&1u) ? sample : 0u),11);
    REQUIRE((STATUS & 15u)==4u,12);
    RESULT = 0x600d0000u | mask;
    for (;;) {}
}
