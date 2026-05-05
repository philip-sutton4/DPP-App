<template>
  <div class="q-pa-md">
    <q-layout>
      <q-header elevated>
        <!-- Header with app name or navigation -->
      </q-header>

      <q-page-container>
        <q-page>
          <q-table :rows="users" :columns="columns" row-key="email">
  <template v-slot:body-cell-role="props">
    <q-td :props="props">
      <q-select
        dense
        outlined
        v-model="props.row.role"
        :options="roles"
        emit-value
        map-options
        @update:model-value="val => updateUserRole(props.row.email, val)"
      />
    </q-td>
  </template>
  <template v-slot:body-cell-actions="props">
  <q-td :props="props">
    <q-btn
      flat
      dense
      icon="delete"
      color="negative"
      @click="deleteUser(props.row.email)"
    />
  </q-td>
</template>
</q-table>


          <q-dialog v-model="isDialogOpen">
            <q-card>
              <q-card-section>
                <q-form @submit.prevent="submitForm">
                  <q-input v-model="form.name" label="Name" required />
                  <q-input v-model="form.email" label="Email" required type="email" />
                  <q-select v-model="form.role" label="Role" :options="roles" required />
                  <q-btn label="Save" color="primary" type="submit" class="q-mt-md" />
                </q-form>
              </q-card-section>
            </q-card>
          </q-dialog>
        </q-page>
      </q-page-container>
    </q-layout>
  </div>
</template>
<script>
import { API_URL } from 'src/config/api'
export default {
  data() {
    return {
      users: [],
      roles: ['Read', 'Write', 'Delete', 'Admin'],
      columns: [
        { name: 'email', label: 'Email', align: 'left', field: 'email' },
        { name: 'role', label: 'Role', align: 'left', field: 'role' },
        { name: 'actions', label: 'Actions', align: 'center', field: 'actions', sortable: false }
      ],
      form: {
        email: ''
      },
      isDialogOpen: false
    };
  },
  mounted() {
    this.fetchUsers();
  },
  methods: {
    async fetchUsers() {
      try {
        const response = await fetch(`${API_URL}/users`);
        const data = await response.json();

        // Default role to "Read" if not provided
        this.users = data.map(user => ({
          ...user,
          role: user.role || 'Read'
        }));
      } catch (err) {
        console.error('Failed to fetch users:', err);
      }
    },
    async submitForm() {
      try {
        const newUser = {
          email: this.form.email,
          role: 'Read' // assign default role
        };

        const response = await fetch(`${API_URL}/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser)
        });

        if (!response.ok) throw new Error('Failed to save user');

        this.isDialogOpen = false;
        this.fetchUsers();
      } catch (err) {
        console.error(err);
        alert('Error saving user');
      }
    },
async updateUserRole(email, newRole) {
  try {
    const response = await fetch(`${API_URL}/users/roles`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role: newRole })
    });

    if (!response.ok) throw new Error('Failed to update role');
  } catch (err) {
    console.error(err);
    alert('Error updating user role');
  }
},

async deleteUser(email) {
  if (!confirm(`Are you sure you want to delete user: ${email}?`)) return;

  try {
    const response = await fetch(`${API_URL}/users/${encodeURIComponent(email)}`, {
      method: 'DELETE'
    });

    if (!response.ok) throw new Error('Failed to delete user');

    this.fetchUsers(); // Refresh the list after deletion
  } catch (err) {
    console.error(err);
    alert('Error deleting user');
  }
}

  }
};
</script>