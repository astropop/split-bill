package com.splitbill.splitbill.dto;

import lombok.Data;

@Data
public class UpdateBillDto {
    private String passCode;
    private BillDto data;
}
