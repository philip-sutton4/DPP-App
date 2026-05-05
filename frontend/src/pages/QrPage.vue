<template>  
  <div class="q-pa-md">
    <div class="row q-col-gutter-md q-mb-md">
      <div class="col">
        <q-input outlined dense v-model="filters.gtin" label="Filter GTIN" />
      </div>
      <div class="col">
        <q-input outlined dense v-model="filters.batchNumber" label="Filter Batch Number" />
      </div>
      <div class="col">
        <q-input outlined dense v-model="filters.serialNumber" label="Filter Serial Number" />
      </div>
      <div class="col">
        <q-input outlined dense v-model="filters.expirationDate" label="Filter Expiration Date" />
      </div>
    </div>

    <q-table
      title="Digital Product Passports"
      :rows="filteredRows"
      :columns="columns"
      row-key="gtin"
      selection="multiple"
      v-model:selected="selected"
      :rows-per-page-options="[5, 10, 20]"
    />

    <div class="q-mt-md">
      <q-btn
        label="Download QR"
        color="primary"
        :disable="selected.length === 0"
        @click="processSelected"
      />
      <q-btn
        label="Clear Selected"
        color="primary"
        class="q-ml-sm"
        :disable="selected.length === 0"
        @click="clearSelected"
      />
      <q-btn
        label="Delete Selected"
        color="negative"
        class="q-ml-sm"
        :disable="selected.length === 0"
        @click="deleteSelected"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { API_URL } from 'src/config/api'

const filters = ref({
  gtin: '',
  batchNumber: '',
  serialNumber: '',
  expirationDate: ''
})

const selected = ref([])

const rows = ref([])

// Define columns based on the new structure
const columns = [
  { name: 'gtin', label: 'GTIN', field: 'gtin', align: 'left', sortable: true },
  { name: 'batchNumber', label: 'Batch Number', field: 'batchNumber', align: 'left', sortable: true },
  { name: 'serialNumber', label: 'Serial Number', field: 'serialNumber', align: 'left' },
  { name: 'expirationDate', label: 'Expiration Date', field: 'expirationDate', align: 'left' }
]

// Fetch data from backend on component mount
onMounted(async () => {
  try {
    const response = await fetch(`${API_URL}/products`)
    if (!response.ok) {
      throw new Error('Failed to fetch products')
    }
    const data = await response.json()
    rows.value = data
  } catch (error) {
    console.error('Error fetching products:', error)
  }
})

// Filter rows based on the user inputs
const filteredRows = computed(() => {
  return rows.value.filter(row => {
    return Object.entries(filters.value).every(([key, input]) => {
      const value = String(row[key] || '').toLowerCase()
      const term = input.toLowerCase().trim()
      if (!term) return true

      const escaped = term.replace(/[-\\^$+?.()|[\]{}]/g, '\\$&')
      const pattern = '^' + escaped.replace(/\*/g, '.*').replace(/\\\?/g, '.') + '$'
      const regex = new RegExp(pattern, 'i')

      return regex.test(value)
    })
  })
})

// Function for handling QR code download (single or multiple)
function processSelected() {
  const baseUrl = `${API_URL}/downloads`

  if (selected.value.length === 1) {
    // Single download
    const gtin = selected.value[0].gtin
    const link = document.createElement('a')
    link.href = `${baseUrl}/${gtin}`
    link.download = `${gtin}.svg`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } else if (selected.value.length > 1) {
    // Multiple downloads: request ZIP

    const gtins = selected.value.map(r => r.gtin).join(',')
    const url = `${baseUrl}/zip?gtins=${encodeURIComponent(gtins)}`

    const link = document.createElement('a')
    link.href = url
    link.download = 'qr-codes.zip'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}

function clearSelected() {
  selected.value = [];
}

async function deleteSelected() {
  const confirm = window.confirm(`Are you sure you want to delete ${selected.value.length} item(s)?`)
  if (!confirm) return

  for (const product of selected.value) {
    try {
      const response = await fetch(`${API_URL}/products`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ gtin: product.gtin })
      })

      if (!response.ok) {
        throw new Error(`Failed to delete product with GTIN: ${product.gtin}`)
      }

      // Remove from local table
      rows.value = rows.value.filter(row => row.gtin !== product.gtin)

    } catch (error) {
      console.error(error)
      alert(`Error deleting product with GTIN: ${product.gtin}`)
    }
  }

  // Clear selection
  selected.value = []
}
</script>
