package com.sridevisarees.backend.controller;

import com.sridevisarees.backend.dto.ApiResponse;
import com.sridevisarees.backend.service.FileUploadService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

@RestController
public class FileUploadController {

    private final FileUploadService fileUploadService;

    public FileUploadController(FileUploadService fileUploadService) {
        this.fileUploadService = fileUploadService;
    }

    /**
     * Admin endpoint: safe image upload.
     * Enforces:
     * - Only image/jpeg, image/png, image/webp.
     * - Magic bytes inspection.
     * - 5 MB maximum size.
     * - Random UUID filenames.
     * - Rejection of SVG/XML.
     */
    @PostMapping("/api/admin/uploads")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<FileUploadService.UploadResult>> uploadImage(
            @RequestParam("file") MultipartFile file) throws IOException {
        FileUploadService.UploadResult result = fileUploadService.storeImage(file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Image uploaded successfully.", result));
    }

    /**
     * Public endpoint: serves uploaded product images from MongoDB (with disk fallback).
     */
    @GetMapping("/uploads/{filename}")
    public ResponseEntity<byte[]> serveUploadedImage(@PathVariable String filename) {
        return fileUploadService.loadImage(filename)
                .map(img -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(
                                img.getContentType() != null ? img.getContentType() : "image/jpeg"))
                        .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic())
                        .body(img.getData()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}

