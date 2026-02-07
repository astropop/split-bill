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

import java.util.Optional;

@Service
@Transactional
public class BillService {

    private static final int PUBLIC_CODE_LENGTH = 8;

    private static final int PASS_CODE_LENGTH = 6;

    @Autowired
    private BillRepository repository;


    /**
     * Check bill by public and pass code
     * return 0 : input null value
     * return 2 : public code not matching the length
     * return 3 : pass code not matching the length
     * return 9 : bill not exist
     * return 1 : bill existed
     * @param publicCode
     * @param passCode
     * @return
     */
    public Integer checkExistingBill(String publicCode, String passCode) {
        if (publicCode == null || passCode == null) {
            return 0;
        }

        if (publicCode.length() != PUBLIC_CODE_LENGTH) {
            return 2;
        }

        if (passCode.length() != PASS_CODE_LENGTH) {
            return 3;
        }

        boolean existingBill = repository.existsByPublicCodeAndPassCode(publicCode, passCode);
        if (!existingBill) {
            return 9;
        }
        return 1;
    }

    /**
     * 1. find existing code
     * 2.1 update bill
     * 2.2 create a new bill if not exist
     * 3. add users
     *  param publicCode
     * @param dto return public code and pass code
     * @return
     */
    public BillResponseDto saveOrUpdate(String publicCode, BillDto dto) {
        Bill bill;

        Optional<Bill> existingBill = repository.findByPublicCode(publicCode);

        if (existingBill.isPresent()) {

            bill = existingBill.get();
            bill.setGroupName(dto.getGroupName());
            bill.setCurrency(dto.getCurrency());

            bill.getParticipants().clear();
        } else {

            bill = new Bill();
            bill.setPublicCode(publicCode != null ? publicCode : generateNewPublicCode());
            bill.setPassCode(generateNewPassCode());
            bill.setGroupName(dto.getGroupName());
            bill.setCurrency(dto.getCurrency());
        }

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
     * generate new public code with no duplicate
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
     * @return new code
     */
    private String generateNewPassCode() {
        return Util.generate(PASS_CODE_LENGTH);
    }
}