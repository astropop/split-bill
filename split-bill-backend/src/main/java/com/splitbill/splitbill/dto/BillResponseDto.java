package com.splitbill.splitbill.dto;

import lombok.Data;

@Data
public class BillResponseDto {
    private String publicCode;
    private String passCode;

    public BillResponseDto(String publicCode, String passCode) {
        this.publicCode = publicCode;
        this.passCode = passCode;
    }
}
