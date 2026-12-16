package com.hemang.splittracker.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "groups")

public class Group{
    @Id
    private String id;
    private String name;
    private String description;
    private List<String> memberIds = new ArrayList<>();
    private LocalDateTime createdAt = LocalDateTime.now();
}