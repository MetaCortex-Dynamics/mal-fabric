`timescale 1ns/1ps
module mailbox_tb;
    reg clk=0,resetn=1,post=0;
    reg [1:0] take=0;
    reg [31:0] word_in=0;
    wire ready,rejected;
    wire [31:0] data;
    wire [1:0] pending, connected;
    integer mask, prior, new_offer, readers, tests=0;
    mailbox dut(clk,resetn,post,word_in,take,ready,connected,pending,data,rejected);
    task pulse;
        input rst;
        input offer;
        input [1:0] who;
        input [31:0] payload;
        begin
            resetn=rst; post=offer; take=who; word_in=payload;
            #2 clk=1; #2 clk=0; #1;
        end
    endtask
    task check_state;
        input [1:0] due;
        input [31:0] payload;
        input busy_refusal;
        begin
            if (pending!==due || data!==payload || ready!==(due==0) ||
                connected!==mask[1:0] || rejected!==busy_refusal)
                $fatal(1,"expected due=%b data=%h rejected=%b got %b %h %b",due,payload,busy_refusal,pending,data,rejected);
        end
    endtask
    initial begin
        if (!$value$plusargs("expected=%d",mask)) $fatal(1,"missing mask");
        for(prior=0;prior<4;prior=prior+1) if((prior&mask)==prior)
        for(new_offer=0;new_offer<2;new_offer=new_offer+1)
        for(readers=0;readers<4;readers=readers+1) begin
            pulse(0,1,3,32'h7777);
            check_state(0,0,0);
            pulse(1,1,3,32'habcde123); // simultaneous takes cannot consume a new word
            check_state(mask,32'habcde123,0);
            pulse(1,0,~prior,0);
            check_state(prior,32'habcde123,0);
            pulse(1,new_offer,readers,32'h12345678);
            if (prior==0 && new_offer) check_state(mask,32'h12345678,0);
            else check_state(prior & ~readers,32'habcde123,prior!=0 && new_offer);
            tests=tests+1;
        end
        $display("PASS mailbox readers=%b reachable control cases=%0d",connected,tests);
        $finish;
    end
endmodule
