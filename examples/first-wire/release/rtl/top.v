// SPDX-License-Identifier: Apache-2.0
// Tang Nano 20K. Active-low LED outputs. No external reset or UART.
module top(input wire clk, output wire [5:0] led);
    reg [7:0] boot = 0;
    always @(posedge clk) boot <= {boot[6:0],1'b1};
    wire [31:0] code;
    wire trap, error;
    wire [1:0] pending, connected;
    first_wire_soc soc(.clk(clk),.resetn(boot[7]),.trap(trap),.result(code),
        .pending(pending),.connected(connected),.bus_error(error));
    wire pass = (code[31:2]==30'h18034000 && code[1:0]==connected && pending==0 && |connected);
    wire fault = trap || error || ((code!=0) && !pass);
    assign led = ~{trap, error, connected, fault, pass && !fault};
endmodule
