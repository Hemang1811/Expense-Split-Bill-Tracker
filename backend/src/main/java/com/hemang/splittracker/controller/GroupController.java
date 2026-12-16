package com.hemang.splittracker.controller;

import com.hemang.splittracker.dto.SettlementDTO;
import com.hemang.splittracker.model.Group;
import com.hemang.splittracker.model.User;
import com.hemang.splittracker.repository.GroupRepository;
import com.hemang.splittracker.repository.UserRepository;
import com.hemang.splittracker.service.SettlementService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class GroupController {

    private final GroupRepository groupRepository;
    private final UserRepository userRepository;
    private final SettlementService settlementService;

    // --- User Endpoints ---

    @PostMapping("/users")
    public ResponseEntity<User> createUser(@RequestBody User user) {
        return userRepository.findByEmail(user.getEmail())
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.CREATED).body(userRepository.save(user)));
    }

    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userRepository.findAll());
    }

    // --- Group Endpoints ---

    @PostMapping("/groups")
    public ResponseEntity<Group> createGroup(@RequestBody Group group) {
        if (group.getCreatedAt() == null) {
            group.setCreatedAt(LocalDateTime.now());
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(groupRepository.save(group));
    }

    @GetMapping("/groups")
    public ResponseEntity<List<Group>> getAllGroups() {
        return ResponseEntity.ok(groupRepository.findAll());
    }

    @GetMapping("/groups/{id}")
    public ResponseEntity<Group> getGroupById(@PathVariable String id) {
        return groupRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/groups/{id}/members")
    public ResponseEntity<Group> addMemberToGroup(@PathVariable String id, @RequestBody Map<String, String> payload) {
        String userId = payload.get("userId");
        return groupRepository.findById(id)
                .map(group -> {
                    if (userId != null && !group.getMemberIds().contains(userId)) {
                        group.getMemberIds().add(userId);
                        groupRepository.save(group);
                    }
                    return ResponseEntity.ok(group);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // --- Settlement Endpoint ---

    @GetMapping("/groups/{id}/settlements")
    public ResponseEntity<List<SettlementDTO>> getGroupSettlements(@PathVariable String id) {
        if (!groupRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(settlementService.calculateSettlements(id));
    }
}