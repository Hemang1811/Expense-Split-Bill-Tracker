package com.hemang.splittracker.repository;

import com.hemang.splittracker.model.Expense;
import org.springframework.data.mongodb.repository .MongoRepository;

import java.util.List;

public interface ExpenseRepository  extends MongoRepository<Expense, String>{
    List<Expense> findByGroupIdOrderByCreatedAtDesc(String groupId);
    List<Expense>findByGroupId(String groupId);
}