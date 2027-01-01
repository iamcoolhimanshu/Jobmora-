import axiosClient from './axiosClient';

export const authApi = {
  register: (payload) => axiosClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => axiosClient.post('/auth/login', payload).then((r) => r.data),
};

export const userApi = {
  getMe: () => axiosClient.get('/users/me').then((r) => r.data),
  updateMe: (payload) => axiosClient.put('/users/me', payload).then((r) => r.data),
};

export const fileApi = {
  uploadResume: (file, { saveToProfile = true, onProgress = null } = {}) => {
    const formData = new FormData();
    formData.append('file', file);
    return axiosClient
      .post(`/files/resume?saveToProfile=${saveToProfile}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (onProgress && evt.total) {
            onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      })
      .then((r) => r.data);
  },
};

export const jobApi = {
  searchJobs: (params) => axiosClient.get('/jobs', { params }).then((r) => r.data),
  getJobById: (id) => axiosClient.get(`/jobs/${id}`).then((r) => r.data),
  getJobMatch: (id) => axiosClient.get(`/jobs/${id}/match`).then((r) => r.data),
  getRecommended: () => axiosClient.get('/jobs/recommended').then((r) => r.data),
  getPublicStats: () => axiosClient.get('/jobs/stats').then((r) => r.data),
  applyToJob: (id, payload) => axiosClient.post(`/jobs/${id}/apply`, payload).then((r) => r.data),
  saveJob: (id) => axiosClient.post(`/jobs/${id}/save`).then((r) => r.data),
  unsaveJob: (id) => axiosClient.delete(`/jobs/${id}/save`).then((r) => r.data),
};

export const skillTestApi = {
  getMySkills: () => axiosClient.get('/skill-tests/my-skills').then((r) => r.data),
  startTest: (payload) => axiosClient.post('/skill-tests/start', payload).then((r) => r.data),
  submitAttempt: (attemptId, answers) =>
    axiosClient.post(`/skill-tests/attempts/${attemptId}/submit`, { answers }).then((r) => r.data),
  getMyAttempts: () => axiosClient.get('/skill-tests/attempts/me').then((r) => r.data),
  getAttemptById: (attemptId) =>
    axiosClient.get(`/skill-tests/attempts/${attemptId}`).then((r) => r.data),
};

export const badgeApi = {
  getMyBadges: () => axiosClient.get('/badges/me').then((r) => r.data),
  getUserBadges: (userId) => axiosClient.get(`/users/${userId}/badges`).then((r) => r.data),
};

export const certificateApi = {
  getMy: () => axiosClient.get('/certificates/me').then((r) => r.data),
  verifyByCode: (code) => axiosClient.get(`/certificates/verify/${code}`).then((r) => r.data),
};

export const resumeAnalyzerApi = {
  analyze: (file, { jobId = null, onProgress = null } = {}) => {
    const formData = new FormData();
    formData.append('file', file);
    if (jobId) formData.append('jobId', jobId);
    return axiosClient
      .post('/resume/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (onProgress && evt.total) {
            onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      })
      .then((r) => r.data);
  },
  getHistory: () => axiosClient.get('/resume/history').then((r) => r.data),
};

export const seekerApi = {
  getMyApplications: () => axiosClient.get('/applications/me').then((r) => r.data),
  getSavedJobs: () => axiosClient.get('/saved-jobs').then((r) => r.data),
};

export const recruiterApi = {
  getMyJobs: () => axiosClient.get('/recruiter/jobs').then((r) => r.data),
  createJob: (payload) => axiosClient.post('/recruiter/jobs', payload).then((r) => r.data),
  updateJob: (id, payload) => axiosClient.put(`/recruiter/jobs/${id}`, payload).then((r) => r.data),
  closeJob: (id) => axiosClient.delete(`/recruiter/jobs/${id}`).then((r) => r.data),
  getJobApplicants: (id) => axiosClient.get(`/recruiter/jobs/${id}/applications`).then((r) => r.data),
  updateApplicationStatus: (appId, status) =>
    axiosClient.patch(`/recruiter/applications/${appId}/status`, { status }).then((r) => r.data),
  getStats: () => axiosClient.get('/recruiter/stats').then((r) => r.data),
  inviteVideoInterview: (appId, payload) =>
    axiosClient.post(`/recruiter/applications/${appId}/video-interview`, payload).then((r) => r.data),
  reviewVideoInterview: (interviewId, payload) =>
    axiosClient.patch(`/recruiter/video-interviews/${interviewId}/review`, payload).then((r) => r.data),
  scheduleLiveInterview: (appId, payload) =>
    axiosClient.post(`/recruiter/applications/${appId}/live-interview`, payload).then((r) => r.data),
};

export const mockInterviewApi = {
  start: (payload) => axiosClient.post('/mock-interviews', payload).then((r) => r.data),
  submitAnswer: (id, payload) =>
    axiosClient.post(`/mock-interviews/${id}/answer`, payload).then((r) => r.data),
  finish: (id) => axiosClient.post(`/mock-interviews/${id}/finish`).then((r) => r.data),
  getAll: () => axiosClient.get('/mock-interviews').then((r) => r.data),
  getById: (id) => axiosClient.get(`/mock-interviews/${id}`).then((r) => r.data),
};

export const videoInterviewApi = {
  getMy: () => axiosClient.get('/video-interviews/me').then((r) => r.data),
  getById: (id) => axiosClient.get(`/video-interviews/${id}`).then((r) => r.data),
  uploadAnswer: (id, { questionIndex, durationSeconds, file, onProgress = null }) => {
    const formData = new FormData();
    formData.append('questionIndex', String(questionIndex));
    formData.append('durationSeconds', String(durationSeconds));
    formData.append('file', file, 'answer.webm');
    return axiosClient
      .post(`/video-interviews/${id}/answers`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (onProgress && evt.total) {
            onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      })
      .then((r) => r.data);
  },
};

export const liveInterviewApi = {
  getMy: () => axiosClient.get('/live-interviews/me').then((r) => r.data),
  joinRoom: (roomCode) =>
    axiosClient.get(`/live-interviews/room/${roomCode}`).then((r) => r.data),
  endRoom: (roomCode) =>
    axiosClient.patch(`/live-interviews/room/${roomCode}/end`).then((r) => r.data),
};

export const chatApi = {
  getConversations: () => axiosClient.get('/chat/conversations').then((r) => r.data),
  getMessages: (conversationId, params = { page: 0, size: 50 }) =>
    axiosClient.get(`/chat/conversations/${conversationId}/messages`, { params }).then((r) => r.data),
  startConversation: (payload) =>
    axiosClient.post('/chat/conversations', payload).then((r) => r.data),
  sendMessageRest: (conversationId, payload) =>
    axiosClient.post(`/chat/conversations/${conversationId}/messages`, payload).then((r) => r.data),
  markRead: (conversationId) =>
    axiosClient.patch(`/chat/conversations/${conversationId}/read`).then((r) => r.data),
};

export const analyticsApi = {
  getSeeker: (days = 30) =>
    axiosClient.get('/analytics/me', { params: { days } }).then((r) => r.data),
  getRecruiter: (days = 30) =>
    axiosClient.get('/recruiter/analytics', { params: { days } }).then((r) => r.data),
  getAdmin: (days = 30) =>
    axiosClient.get('/admin/analytics', { params: { days } }).then((r) => r.data),
  getCandidateScreening: (candidateId) =>
    axiosClient.get(`/recruiter/candidates/${candidateId}/screening`).then((r) => r.data),
};

export const notificationApi = {
  getAll: () => axiosClient.get('/notifications').then((r) => r.data),
  markRead: (id) => axiosClient.patch(`/notifications/${id}/read`).then((r) => r.data),
};

export const adminApi = {
  getStats: () => axiosClient.get('/admin/stats').then((r) => r.data),
  getUsers: () => axiosClient.get('/admin/users').then((r) => r.data),
  getJobs: () => axiosClient.get('/admin/jobs').then((r) => r.data),
  deleteJob: (id) => axiosClient.delete(`/admin/jobs/${id}`).then((r) => r.data),
};
