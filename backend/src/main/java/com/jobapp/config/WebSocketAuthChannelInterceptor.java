package com.jobapp.config;

import com.jobapp.entity.LiveInterview;
import com.jobapp.entity.User;
import com.jobapp.repository.LiveInterviewRepository;
import com.jobapp.repository.UserRepository;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.security.Principal;
import java.util.List;

/**
 * Intercepts inbound STOMP WebSocket frames to verify JWT tokens on CONNECT and participant ownership on SUBSCRIBE.
 */
@Component
public class WebSocketAuthChannelInterceptor implements ChannelInterceptor {

    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;
    private final LiveInterviewRepository liveInterviewRepository;

    // Injects JWT validator and repositories used to authenticate STOMP sessions and live interview rooms.
    public WebSocketAuthChannelInterceptor(
            JwtUtil jwtUtil,
            UserRepository userRepository,
            LiveInterviewRepository liveInterviewRepository
    ) {
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
        this.liveInterviewRepository = liveInterviewRepository;
    }

    // Validates Bearer JWT on STOMP CONNECT and restricts /topic/live/{roomCode} subscriptions to the two participants.
    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new AccessDeniedException("Missing Authorization Bearer JWT on WebSocket CONNECT");
            }

            String token = authHeader.substring(7).trim();
            if (!jwtUtil.isTokenValid(token)) {
                throw new AccessDeniedException("Invalid or expired WebSocket JWT");
            }

            String email = jwtUtil.extractEmail(token);
            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new AccessDeniedException("Authenticated WebSocket user not found"));

            // Bind the user's email as STOMP Principal so /user/queue/messages and @MessageMapping receive it.
            SimpleGrantedAuthority authority = new SimpleGrantedAuthority("ROLE_" + user.getRole().name());
            UsernamePasswordAuthenticationToken auth =
                    new UsernamePasswordAuthenticationToken(user.getEmail(), null, List.of(authority));
            accessor.setUser(auth);
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            Principal principal = accessor.getUser();
            if (principal == null) {
                throw new AccessDeniedException("Unauthenticated STOMP subscription");
            }

            String destination = accessor.getDestination();
            // Enforce strict 2-participant access on WebRTC signaling topics: /topic/live/{roomCode}.
            if (destination != null && destination.startsWith("/topic/live/")) {
                String roomCode = destination.substring("/topic/live/".length()).trim();
                LiveInterview live = liveInterviewRepository.findByRoomCode(roomCode)
                        .orElseThrow(() -> new AccessDeniedException("Live interview room not found"));

                String callerEmail = principal.getName();
                boolean isParticipant = live.getCandidate().getEmail().equalsIgnoreCase(callerEmail)
                        || live.getRecruiter().getEmail().equalsIgnoreCase(callerEmail);
                if (!isParticipant) {
                    throw new AccessDeniedException("Only the scheduled recruiter and candidate may join this live room");
                }
            }
        }

        return message;
    }
}
