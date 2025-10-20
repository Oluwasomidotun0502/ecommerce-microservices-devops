FROM prom/prometheus:v2.51.0
COPY prometheus.yml /etc/prometheus/prometheus.yml
EXPOSE 8080
CMD ["--config.file=/etc/prometheus/prometheus.yml", "--web.listen-address=:8080", "--storage.tsdb.path=/prometheus"]

