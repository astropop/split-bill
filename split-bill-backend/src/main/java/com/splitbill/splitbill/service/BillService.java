package com.splitbill.splitbill.service;

import com.splitbill.splitbill.dto.BillDto;
import com.splitbill.splitbill.dto.BillResponseDto;
import com.splitbill.splitbill.dto.ParticipantDto;
import com.splitbill.splitbill.entity.Bill;
import com.splitbill.splitbill.entity.BillParticipant;
import com.splitbill.splitbill.repository.BillRepository;
import com.splitbill.splitbill.util.Util;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class BillService {

    private static final int PUBLIC_CODE_LENGTH = 8;

    private static final int PASS_CODE_LENGTH = 6;

    @Autowired
    private BillRepository repository;


    /**
     * API 001P01: create a bill
     * 1 create a new bill
     * 2 add users
     * 3 save into database
     *
     * @param dto group name, currency, list of users
     * @return public code and pass code
     */
    public BillResponseDto saveBill(BillDto dto) {
        Bill bill = new Bill();
        bill.setPublicCode(generateNewPublicCode());
        bill.setPassCode(generateNewPassCode());
        bill.setGroupName(dto.getGroupName());
        bill.setCurrency(dto.getCurrency());

        for (ParticipantDto pDto : dto.getParticipants()) {
            BillParticipant p = new BillParticipant(
                    pDto.getName(),
                    pDto.getAmount(),
                    pDto.getImageData()
            );
            bill.addParticipant(p);
        }

        bill = repository.save(bill);

        return new BillResponseDto(bill.getPublicCode(), bill.getPassCode());
    }

    /**
     * API 003P01: View a bill by guesses
     * 1. verify public code
     * 2. return information in a bill
     *
     * @param publicCode public code from url
     * @return information in a bill
     */
    public BillDto viewBill(String publicCode) {
        if (publicCode == null) {
            return null;
        }
        if (publicCode.length() != PUBLIC_CODE_LENGTH) {
            return null;
        }

        Optional<Bill> existingBill = repository.findByPublicCode(publicCode);
        if (existingBill.isEmpty()) {
            return null;
        }
        Bill bill = existingBill.get();
        return existingBill.map(BillService::getBillDto).orElse(null);
    }

    /**
     * API 004P01: View a bill for editing
     * 1 verify inputs
     * 2 return a bill by codes, null when it is invalid
     *
     * @param publicCode as input
     * @param passCode   as input
     * @return information in a bill
     */
    public BillDto requestBillToEdit(String publicCode, String passCode) throws RuntimeException {
        if (publicCode == null || passCode == null) {
            throw new RuntimeException();
        }
        if (publicCode.length() != PUBLIC_CODE_LENGTH || passCode.length() != PASS_CODE_LENGTH) {
            throw new RuntimeException();
        }

        Optional<Bill> existingBill = repository.findByPublicCodeAndPassCode(publicCode, passCode);

        if (existingBill.isEmpty()) {
            throw new RuntimeException();
        }

        return existingBill.map(BillService::getBillDto).orElse(null);
    }

    /**
     * API 004P02: Update an existing bill by public code and pass code
     * 1 verify inputs
     * 2 update existing bill
     * 3 return codes, null when it is invalid
     *
     * @param publicCode as input
     * @param passCode   as input
     * @param dto        information in form
     * @return codes
     */
    public BillResponseDto updateBill(String publicCode, String passCode, BillDto dto) {
        if (publicCode == null || passCode == null) {
            return null;
        }
        if (publicCode.length() != PUBLIC_CODE_LENGTH || passCode.length() != PASS_CODE_LENGTH) {
            return null;
        }

        Optional<Bill> existingBill = repository.findByPublicCodeAndPassCode(publicCode, passCode);

        if (existingBill.isEmpty()) {
            return null;
        }

        Bill bill = existingBill.get();
        bill.setGroupName(dto.getGroupName());

        bill.getParticipants().clear();
        for (ParticipantDto pDto : dto.getParticipants()) {
            BillParticipant p = new BillParticipant(
                    pDto.getName(),
                    pDto.getAmount(),
                    pDto.getImageData()
            );
            bill.addParticipant(p);
        }

        bill = repository.save(bill);

        return new BillResponseDto(bill.getPublicCode(), bill.getPassCode());
    }

    /**
     * convert entity bill to dto bill
     *
     * @param existingBill entity bill
     * @return dto bill for displaying
     */
    private static BillDto getBillDto(Bill existingBill) {
        BillDto billDto = new BillDto();
        billDto.setGroupName(existingBill.getGroupName());
        billDto.setCurrency(existingBill.getCurrency());

        List<ParticipantDto> participantDtos = new ArrayList<>();
        for (BillParticipant item : existingBill.getParticipants()) {
            ParticipantDto p = new ParticipantDto();
            p.setName(item.getName());
            p.setAmount(item.getAmount());
            p.setImageData(item.getImageData());
            participantDtos.add(p);
        }
        billDto.setParticipants(participantDtos);
        return billDto;
    }

    /**
     * generate new public code with no duplicate
     *
     * @return new code
     */
    private String generateNewPublicCode() {
        String code;
        do {
            code = Util.generate(PUBLIC_CODE_LENGTH);
        } while (repository.existsByPublicCode(code));
        return code;
    }

    /**
     * generate new pass code
     *
     * @return new code
     */
    private String generateNewPassCode() {
        return Util.generate(PASS_CODE_LENGTH);
    }
}