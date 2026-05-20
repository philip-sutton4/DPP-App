<template>
  <q-page class="flex flex-center">
    <q-uploader
      label="Upload CSV files"
      :url="`${API_URL}/uploads/csv`"
      field-name="csvFile"
      accept=".csv"
      :headers="uploadHeaders"
      color="primary"
      bordered
      flat
      class="w-75"
      style="min-height: 500px;"
      multiple
      @uploaded="test"
    />
  </q-page>
</template>

<script>
import { Notify } from 'quasar'
import { API_URL } from 'src/config/api.js'
export default {
  data() {
      return {
        API_URL
      }
    },
  methods: {
    test(response) {
      const xhrResponse = response?.xhr?.responseText;
      if (xhrResponse) {
        const { qrCodesSaved } = JSON.parse(xhrResponse);

        Notify.create({
          type: 'info',
          message: `Uploaded: ${qrCodesSaved?.total} and skipped: ${qrCodesSaved?.skipped} GTIN(s)`,
          position: 'top',
          timeout: 15000
})
      }
    }
  }
}
</script>