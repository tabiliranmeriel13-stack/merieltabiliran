// services/mysqlService.js
import { Platform } from 'react-native';
import { MYSQL_CONFIG } from '../config/database';

// Use your PC's local IP for Android/iOS (mobile can't reach 'localhost')
// Use localhost for web since it runs in the same browser
const API_HOST = Platform.OS === 'web' ? 'localhost' : '192.168.1.6'; // <-- replace with your PC's IP

class MySQLService {
  constructor() {
    this.baseUrl = `http://${API_HOST}/pathfit-api`;
  }

  // Generic API call
  async apiCall(endpoint, method = 'GET', data = null) {
    try {
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
      }

      const url = method === 'GET' && data 
        ? `${this.baseUrl}${endpoint}?${new URLSearchParams(data)}`
        : `${this.baseUrl}${endpoint}`;

      const response = await fetch(url, options);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'API request failed');
      }

      return result;
    } catch (error) {
      console.error('MySQL API Error:', error);
      throw error;
    }
  }

  // Auth Methods
  async register(email, password, role, additionalData = {}) {
    return await this.apiCall('/auth/register.php', 'POST', {
      email,
      password,
      role,
      ...additionalData
    });
  }

  async login(email, password) {
    return await this.apiCall('/auth/login.php', 'POST', {
      email,
      password
    });
  }

  async logout(userId) {
    return await this.apiCall('/auth/logout.php', 'POST', { userId });
  }

  async getCurrentUser(userId) {
    return await this.apiCall('/auth/user.php', 'GET', { userId });
  }

  // User Methods
  async getUser(userId) {
    return await this.apiCall('/users/get.php', 'GET', { userId });
  }

  async updateUser(userId, data) {
    return await this.apiCall('/users/update.php', 'POST', {
      userId,
      ...data
    });
  }

  async getAllUsers(role = null) {
    const params = role ? { role } : {};
    return await this.apiCall('/users/list.php', 'GET', params);
  }

  // Lesson Methods
  async getLessons() {
    return await this.apiCall('/lessons/list.php', 'GET');
  }

  async getLesson(lessonId) {
    return await this.apiCall('/lessons/get.php', 'GET', { lessonId });
  }

  async createLesson(data) {
    return await this.apiCall('/lessons/create.php', 'POST', data);
  }

  async updateLesson(lessonId, data) {
    return await this.apiCall('/lessons/update.php', 'POST', {
      lessonId,
      ...data
    });
  }

  async deleteLesson(lessonId) {
    return await this.apiCall('/lessons/delete.php', 'POST', { lessonId });
  }

  // Quiz Methods
  async getQuizzes(lessonId = null) {
    const params = lessonId ? { lessonId } : {};
    return await this.apiCall('/quizzes/list.php', 'GET', params);
  }

  async getQuiz(quizId) {
    return await this.apiCall('/quizzes/get.php', 'GET', { quizId });
  }

  async createQuiz(data) {
    return await this.apiCall('/quizzes/create.php', 'POST', data);
  }

  async submitQuizAnswer(userId, quizId, answers, score) {
    return await this.apiCall('/quizzes/submit.php', 'POST', {
      userId,
      quizId,
      answers,
      score
    });
  }

  async submitQuizByLesson(userId, lessonTitle, answers, score) {
    return await this.apiCall('/quizzes/submit-by-lesson.php', 'POST', {
      userId,
      lessonTitle,
      answers,
      score
    });
  }

  async getQuizResults(userId, quizId = null) {
    const params = { userId };
    if (quizId) params.quizId = quizId;
    return await this.apiCall('/quizzes/results.php', 'GET', params);
  }

  // Progress Methods
  async getProgress(userId, lessonId = null) {
    const params = { userId };
    if (lessonId) params.lessonId = lessonId;
    return await this.apiCall('/progress/get.php', 'GET', params);
  }

  async updateProgress(userId, lessonId, progress) {
    return await this.apiCall('/progress/update.php', 'POST', {
      userId,
      lessonId,
      progress
    });
  }

  // Student Quiz History (for teachers)
  async getStudentQuizHistory() {
    return await this.apiCall('/students/quiz-history.php', 'GET');
  }

  async deleteStudentQuizHistory(studentId) {
    return await this.apiCall('/students/delete-history.php', 'POST', { studentId });
  }
}

export default new MySQLService();
