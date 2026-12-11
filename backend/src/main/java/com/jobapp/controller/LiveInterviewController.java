package com.jobapp.controller;

import com.jobapp.dto.LiveInterviewResponse;
import com.jobapp.dto.WebRtcSignalMessage;
import com.jobapp.entity.LiveInterview;
import com.jobapp.entity.User;
import com.jobapp.service.LiveInterviewService;
import com.jobapp.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Jobmora REST and STOMP WebSocket signaling endpoints for two-participant WebRTC Live Interviews.
 */
@RestController
@RequestMapping("/api/live-interviews")
public class LiveInterviewController {

    private final LiveInterviewService liveInterviewService;
    private final UserService userService;
    private final SimpMessagingTemplate messagingTemplate;

    // Wires LiveInterviewService, UserService, and STOMP SimpMessagingTemplate.
    public LiveInterviewController(
            LiveInterviewService liveInterviewService,
            UserService userService,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.liveInterviewService = liveInterviewService;
        this.userService = userService;
        this.messagingTemplate = messagingTemplate;
    }

    // Lists all scheduled or active WebRTC live interviews for the logged-in candidate or recruiter.
    @GetMapping("/me")
    public ResponseEntity<List<LiveInterviewResponse>> listMyLiveInterviews(Authentication auth) {
        return ResponseEntity.ok(liveInterviewService.listMyLiveInterviews(auth.getName()));
    }

    // Validates participant JWT ownership and returns room metadata when joining /live/{roomCode}.
    @GetMapping("/room/{roomCode}")
    public ResponseEntity<LiveInterviewResponse> joinLiveRoom(
            @PathVariable String roomCode,
            Authentication auth
    ) {
        return ResponseEntity.ok(liveInterviewService.joinRoom(roomCode, auth.getName()));
    }

    // Marks a live interview session as ENDED when either participant finishes the call.
    @PatchMapping("/room/{roomCode}/end")
    public ResponseEntity<LiveInterviewResponse> endLiveRoom(
            @PathVariable String roomCode,
            Authentication auth
    ) {
        return ResponseEntity.ok(liveInterviewService.endRoom(roomCode, auth.getName()));
    }

    // Relays WebRTC SDP offer/answer, ICE candidate, and side-chat frames strictly between the 2 verified participants.
    @MessageMapping("/live/{roomCode}/signal")
    public void relayWebRtcSignal(
            @DestinationVariable String roomCode,
            @Payload WebRtcSignalMessage signal,
            Principal principal
    ) {
        if (principal == null) {
            return;
        }
        // Verify sender is strictly either the recruiter or the candidate for this room.
        LiveInterview room = liveInterviewService.getAuthorizedRoom(roomCode, principal.getName());
        User sender = userService.getUserEntityByEmail(principal.getName());

        signal.setSenderEmail(sender.getEmail());
        signal.setSenderName(sender.getFullName());
        signal.setTimestamp(LocalDateTime.now().toString());

        messagingTemplate.convertAndSend("/topic/live/" + room.getRoomCode(), signal);
    }
}
