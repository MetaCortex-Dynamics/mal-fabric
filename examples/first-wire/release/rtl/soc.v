// SPDX-License-Identifier: Apache-2.0
// One RV32I hart, 1 KiB synchronous instruction ROM, full-word MMIO only.
module first_wire_soc(
    input wire clk, input wire resetn,
    output wire trap, output reg [31:0] result,
    output wire [1:0] pending, output wire [1:0] connected,
    output reg bus_error
);
    wire valid, instr;
    reg ready;
    wire [31:0] addr, wdata;
    wire [3:0] wstrb;
    reg [31:0] rdata;
    picorv32 #(.ENABLE_COUNTERS(0),.ENABLE_COUNTERS64(0),.ENABLE_IRQ(0),
               .PROGADDR_RESET(0),.CATCH_MISALIGN(1),.CATCH_ILLINSN(1)) cpu (
        .clk(clk),.resetn(resetn),.trap(trap),
        .mem_valid(valid),.mem_instr(instr),.mem_ready(ready),
        .mem_addr(addr),.mem_wdata(wdata),.mem_wstrb(wstrb),.mem_rdata(rdata),
        .pcpi_wr(1'b0),.pcpi_rd(32'd0),.pcpi_wait(1'b0),.pcpi_ready(1'b0),.irq(32'd0)
    );
    reg [31:0] rom [0:255];
    initial $readmemh("build/firmware.hex",rom);
    localparam STATUS=32'h10000000, POST=32'h10000004, WORK=32'h10000008,
               AUDIT=32'h1000000c, RESULT=32'h10000010;
    wire [31:0] payload;
    wire free_slot, refused;
    wire request = resetn && valid && !ready;
    wire rd = request && !instr && (wstrb == 0);
    wire wr = request && !instr && (wstrb == 4'hf);
    wire [1:0] take = {rd && addr==AUDIT, rd && addr==WORK};
    mailbox box0(.clk(clk),.resetn(resetn),.post(wr && addr==POST),.word_in(wdata),
        .take(take),.ready(free_slot),.connected(connected),.pending(pending),
        .word_out(payload),.rejected(refused));

    // The request is sampled once. Data and ready are returned the next cycle.
    always @(posedge clk) begin
        if (!resetn) begin
            ready <= 0;
            result <= 0;
            bus_error <= 0;
            rdata <= 0;
        end else begin
            ready <= request;
            if (request) begin
                rdata <= 0;
                if (instr && addr[31:10]==0 && addr[1:0]==0 && wstrb==0)
                    rdata <= rom[addr[9:2]];
                else if (rd && addr==STATUS)
                    rdata <= {22'd0,connected,4'd0,refused,free_slot,pending};
                else if (rd && addr==WORK) rdata <= pending[0] ? payload : 0;
                else if (rd && addr==AUDIT) rdata <= pending[1] ? payload : 0;
                else if (wr && addr==RESULT) result <= wdata;
                else if (!(wr && addr==POST)) bus_error <= 1;
            end
        end
    end
endmodule
