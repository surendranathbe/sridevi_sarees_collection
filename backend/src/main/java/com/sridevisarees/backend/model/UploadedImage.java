package com.sridevisarees.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "uploaded_images")
public class UploadedImage {

    @Id
    private String id;

    @Indexed(unique = true)
    private String filename;

    private String contentType;
    private byte[] data;
    private long size;
    private Instant createdAt;

    public UploadedImage() {
        this.createdAt = Instant.now();
    }

    public UploadedImage(String filename, String contentType, byte[] data, long size) {
        this();
        this.filename = filename;
        this.contentType = contentType;
        this.data = data;
        this.size = size;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getFilename() {
        return filename;
    }

    public void setFilename(String filename) {
        this.filename = filename;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public byte[] getData() {
        return data;
    }

    public void setData(byte[] data) {
        this.data = data;
    }

    public long getSize() {
        return size;
    }

    public void setSize(long size) {
        this.size = size;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
