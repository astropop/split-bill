package com.splitbill.splitbill.dto;

import lombok.Data;
import lombok.NonNull;

import java.util.List;

@Data
public class BillDto {
    private String groupName;
    private String currency;
    private List<ParticipantDto> participants;
}
