// SPDX-License-Identifier: Apache-2.0
// A take applies only to the opening visible before this rising edge.
module mailbox(
    input wire clk, input wire resetn,
    input wire post, input wire [31:0] word_in, input wire [1:0] take,
    output wire ready, output wire [1:0] connected,
    output reg [1:0] pending, output reg [31:0] word_out, output reg rejected
);
    `include "routes.vh"
    assign connected = READERS;
    assign ready = (pending == 0);
    always @(posedge clk) begin
        if (!resetn) begin
            pending <= 0;
            word_out <= 0;
            rejected <= 0;
        end else if (post && ready) begin
            word_out <= word_in;
            pending <= READERS;
            rejected <= 0;
        end else begin
            pending <= pending & ~take;
            if (post) rejected <= 1;
        end
    end
endmodule
