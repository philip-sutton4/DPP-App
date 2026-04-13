const { MeterProvider, PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
const { PrometheusExporter } = require('@opentelemetry/exporter-prometheus');
const { metrics } = require('@opentelemetry/api');

const exporter = new PrometheusExporter({ port: 9464, host: '0.0.0.0' }, () => {
  console.log('Prometheus scrape endpoint: http://0.0.0.0:9464/metrics');
});

const meterProvider = new MeterProvider({
  readers: [exporter],
});

metrics.setGlobalMeterProvider(meterProvider);

const meter = metrics.getMeter('dpp-admin-backend', '1.0.0');

// Counter: total number of documents uploaded
const uploadCounter = meter.createCounter('dpp_documents_uploaded_total', {
  description: 'Total number of CSV documents successfully uploaded and processed',
});

// Counter: skipped documents (already existing GTINs)
const skippedCounter = meter.createCounter('dpp_documents_skipped_total', {
  description: 'Total number of GTINs skipped because they already exist in the DB',
});

// Histogram: time spent processing each upload (in milliseconds)
const uploadDurationHistogram = meter.createHistogram('dpp_upload_duration_ms', {
  description: 'Time taken to process a CSV upload in milliseconds',
  unit: 'ms',
});

module.exports = { uploadCounter, skippedCounter, uploadDurationHistogram };
