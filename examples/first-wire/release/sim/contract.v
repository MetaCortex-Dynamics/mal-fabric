// For arbitrary current state and arbitrary inputs, constrain nothing at t=1.
// At t=2 compare every output with its value prescribed by the t=1 snapshot.
module contract #(parameter [1:0] EXPECT=3) (
    input clk, resetn, post, input [1:0] take, input [31:0] word_in,
    output good
);
    wire [1:0] pending, connected;
    wire [31:0] data;
    wire ready,rejected;
    mailbox m(clk, resetn, post, word_in, take, ready, connected, pending, data, rejected);
    reg [31:0] expected_word;
    reg [1:0] expected_due;
    reg expected_refusal;
    wire occupied = |pending;
    always @(posedge clk) begin
        expected_word <= !resetn ? 0 : (post && !occupied ? word_in : data);
        expected_due <= !resetn ? 0 : occupied ? pending & ~take : post ? EXPECT : 0;
        expected_refusal <= resetn && (post ? occupied : rejected);
    end
    assign good = connected==EXPECT && ready==!(|pending) && expected_due==pending &&
                  expected_refusal==rejected && data==expected_word;
endmodule
