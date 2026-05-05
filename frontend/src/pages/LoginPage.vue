<template>
  <q-page class="flex flex-center">
    <q-card style="width: 400px;">
      <q-card-section class="q-pa-none flex flex-center">
        <img
          src="~assets/7.jpg"
          alt="App Logo"
          style="width: 100%; height: 300px; object-fit: cover; margin-bottom: 16px;"
        />
      </q-card-section>
      <q-card-section>
        <div class="text-h6">{{ isRegister ? 'Register' : 'Login' }}</div>
      </q-card-section>
      <q-card-section>
  <div class="column q-gutter-md">
    <q-input
      filled
      v-model="email"
      label="Email"
      type="text"
    />
    <q-input
      filled
      v-model="password"
      label="Password"
      type="password"
    />
    <q-input
      v-if="isRegister"
      filled
      v-model="confirmPassword"
      label="Confirm Password"
      type="password"
    />
  </div>
</q-card-section>

      <q-card-actions align="between">
        <q-btn
          :label="isRegister ? 'Register' : 'Login'"
          color="primary"
          @click="isRegister ? handleRegister() : handleLogin()"
        />
        <q-btn
          flat
          :label="isRegister ? 'Already have an account? Login' : 'New here? Register'"
          @click="toggleMode"
        />
      </q-card-actions>
    </q-card>
  </q-page>
</template>

<script>
import { API_URL } from 'src/config/api'
export default {
  data() {
    return {
      email: '',
      password: '',
      confirmPassword: '',
      isRegister: false
    };
  },
  methods: {
    toggleMode() {
      this.isRegister = !this.isRegister;
      this.email = '';
      this.password = '';
      this.confirmPassword = '';
    },
    async handleLogin() {
      if (!this.email || !this.password) {
        return this.notify('Please enter both email and password.', 'negative');
      }

      try {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: this.email, password: this.password })
        });

        const data = await response.json();

        if (response.ok) {
          localStorage.setItem('authToken', data.token);
          this.$router.push('/users');
          this.notify('Login successful!', 'positive');
        } else {
          this.notify(data.msg || 'Login failed.', 'negative');
        }
      } catch (err) {
        console.error('Login error:', err);
        this.notify('Login error occurred.', 'negative');
      }
    },
    async handleRegister() {
      if (!this.email || !this.password || !this.confirmPassword) {
        return this.notify('All fields are required.', 'negative');
      }

      if (this.password !== this.confirmPassword) {
        return this.notify('Passwords do not match.', 'negative');
      }

      try {
        const response = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: this.email, password: this.password })
        });

        const data = await response.json();

        if (response.ok) {
          this.notify('Registration successful! Please log in.', 'positive');
          this.toggleMode(); // Switch to login view
        } else {
          this.notify(data.msg || 'Registration failed.', 'negative');
        }
      } catch (err) {
        console.error('Register error:', err);
        this.notify('A System Error has occurred.', 'negative');
      }
    },
    notify(message, type) {
      this.$q.notify({ type, message, position: 'top' });
    }
  }
};
</script>