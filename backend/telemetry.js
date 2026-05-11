const { MeterProvider } = require('@opentelemetry/sdk-metrics');
const { PrometheusExporter } = require('@opentelemetry/exporter-prometheus');
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { MongooseInstrumentation } = require('@opentelemetry/instrumentation-mongoose');
const { HttpInstrumentation } = require('@opentelemetry/instrumentation-http');
const { ExpressInstrumentation } = require('@opentelemetry/instrumentation-express');
const { metrics } = require('@opentelemetry/api');
const { trace } = require('@opentelemetry/api');

const prometheusExporter = new PrometheusExporter({ port: 9464, host: '0.0.0.0' }, () => {
  console.log('Prometheus scrape endpoint: http://0.0.0.0:9464/metrics');
});

const traceExporter = new OTLPTraceExporter({
  url: 'http://tempo.monitoring.svc.cluster.local:4318/v1/traces',
});

const sdk = new NodeSDK({
  metricReader: prometheusExporter,
  traceExporter,
  instrumentations: [
    new HttpInstrumentation(),
    new ExpressInstrumentation(),
    new MongooseInstrumentation(),
  ],
});

sdk.start();

const tracer = trace.getTracer('dpp-admin-backend', '1.0.0');

const meter = metrics.getMeter('dpp-admin-backend', '1.0.0');

// Initialize counters
const uploadCounter = meter.createCounter('dpp_documents_uploaded_total', {
  description: 'Total number of CSV documents processed per GTIN',
});
uploadCounter.add(0, { status: 'success' });
uploadCounter.add(0, { status: 'skipped' });
uploadCounter.add(0, { status: 'error' });

const uploadDurationHistogram = meter.createHistogram('dpp_upload_duration_ms', {
  description: 'Time taken to process each GTIN in milliseconds',
  unit: 'ms',
});

uploadDurationHistogram.record(0);

module.exports = { uploadCounter, uploadDurationHistogram, tracer };