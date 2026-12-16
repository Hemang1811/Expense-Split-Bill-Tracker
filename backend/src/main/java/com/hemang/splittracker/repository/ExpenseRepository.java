package com.hemang.splittracker.repository;

import com.hemang.splittracker.model.Expense;
import org.springframework.data.mongodb.repository .MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository 
public interface ExpenseRepository  extends MongoRepository<Expense, String>{
    List<Expense> findByGroupIdOrderByCreatedAtDesc(String groupId);
    List<Expense>findByGroupId(String groupId);
}