package com.splitbill.splitbill.controller;

import com.splitbill.splitbill.dto.BillDto;
import com.splitbill.splitbill.dto.BillRequestDto;
import com.splitbill.splitbill.dto.BillResponseDto;
import com.splitbill.splitbill.dto.UpdateBillDto;
import com.splitbill.splitbill.service.BillService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sbill")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "${spring.web.cors.allowed-origins}")
public class BillController {
    @Autowired
    private BillService billService;

    /**
     * API 001P01: create a bill
     *
     * @param dto group name, currency, list of users
     * @return public code and pass code
     */
    @PostMapping("/save")
    public ResponseEntity<BillResponseDto> saveBill(@Valid @RequestBody BillDto dto) {
        try {
            BillResponseDto bill = billService.saveBill(dto);
            return ResponseEntity.ok(bill);
        } catch (Exception e) {
            log.error("Error saveBill", e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    /**
     * API 003P01: view a bill
     *
     * @param publicCode public code in url
     * @return group name, currency, list of users
     */
    @GetMapping("/view/{publicCode}")
    public ResponseEntity<BillDto> viewBill(@PathVariable String publicCode) {
        try {
            BillDto dto = billService.viewBill(publicCode);
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            log.error("Error viewBill", e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    /**
     * API 004P01: request a bill for editing
     *
     * @param requestDto on form
     * @return group name, currency, list of users
     */
    @PostMapping("/request")
    public ResponseEntity<BillDto> requestBillToEdit(@RequestBody BillRequestDto requestDto) {
        try {
            BillDto dto = billService.requestBillToEdit(requestDto.getPublicCode(), requestDto.getPassCode());
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            log.error("Error viewBillToEdit", e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    /**
     * API 004P02: update a bill for editing
     *
     * @param publicCode
     * @param updateBillDto
     * @return
     */
    @PutMapping("/edit/{publicCode}")
    public ResponseEntity<BillResponseDto> updateBill(@PathVariable String publicCode, @RequestBody UpdateBillDto updateBillDto) {
        try {
            BillResponseDto bill = billService.updateBill(publicCode, updateBillDto.getPassCode(), updateBillDto.getData());
            return ResponseEntity.ok(bill);
        } catch (Exception e) {
            log.error("Error saveBill", e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }
}
