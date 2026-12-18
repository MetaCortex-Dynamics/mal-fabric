`timescale 1ns/1ps
module soc_tb;
    reg clk=0;
    always #5 clk = !clk;
    wire [5:0] led;
    top dut(.clk(clk),.led(led));
    integer cycles=0, posts=0, takes=0;
    integer expected;
    reg [1023:0] wave;
    initial begin
        if (!$value$plusargs("expected=%d", expected)) $fatal(1, "missing external expectation");
        if ($value$plusargs("wave=%s",wave)) begin
            $dumpfile(wave);
            $dumpvars(1,dut.soc.box0);
            $dumpvars(1,dut);
        end
    end
    always @(negedge clk) begin
        cycles=cycles+1;
        if (cycles>10000) $fatal(1,"timeout");
        if (dut.boot[7]) begin
            if (dut.trap!==0 || dut.error!==0) $fatal(1,"CPU or bus fault");
            if (dut.connected!==expected[1:0]) $fatal(1,"route mask differs from external expectation");
            if (dut.soc.box0.post) begin
                posts=posts+1;
                if (dut.soc.box0.ready!==(posts!=2)) $fatal(1,"unexpected acceptance");
                $display("cycle=%0d post=%h ready=%b pending=%b",cycles,dut.soc.wdata,dut.soc.box0.ready,dut.pending);
            end
            if (|dut.soc.take) begin
                takes=takes+1;
                $display("cycle=%0d take=%b pending_before=%b",cycles,dut.soc.take,dut.pending);
            end
            if (dut.code!==0) begin
                if (dut.code!==(32'h600d0000|expected) || dut.pending!==0 ||
                    led!==~{2'b00,expected[1:0],2'b01} || posts!=3 || takes!=5)
                    $fatal(1,"unexpected result=%h led=%b",dut.code,led);
                $display("PASS RV32I readers=%b signature=%h cycles=%0d led_n=%b",dut.connected,dut.code,cycles,led);
                $finish;
            end
        end
    end
endmodule
