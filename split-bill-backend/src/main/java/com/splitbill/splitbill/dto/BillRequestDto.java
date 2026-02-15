package com.splitbill.splitbill.dto;

import lombok.Data;

@Data
public class BillRequestDto {
    private String publicCode;
    private String passCode;
}
