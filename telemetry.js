const { MeterProvider, PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
const { PrometheusExporter } = require('@opentelemetry/exporter-prometheus');
const { metrics } = require('@opentelemetry/api');
const { MongooseInstrumentation } = require('@opentelemetry/instrumentation-mongoose');
const { NodeSDK } = require('@opentelemetry/sdk-node');

const sdk = new NodeSDK({
  metricReader: exporter,
  instrumentations: [
    new MongooseInstrumentation(),
  ],
});

sdk.start();

const exporter = new PrometheusExporter({ port: 9464 }, () => {
  console.log('Prometheus scrape endpoint: http://localhost:9464/metrics');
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

// Histogram: time spent processing each upload (in milliseconds)
const uploadDurationHistogram = meter.createHistogram('dpp_upload_duration_ms', {
  description: 'Time taken to process a CSV upload in milliseconds',
  unit: 'ms',
});

uploadCounter.add(0, { status: 'success' });
uploadCounter.add(0, { status: 'skipped' });
uploadCounter.add(0, { status: 'error' });

uploadDurationHistogram.record(0);

module.exports = { uploadCounter, uploadDurationHistogram };
