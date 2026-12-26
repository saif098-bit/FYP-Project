FROM lernova-cloud:worker
USER root
RUN mkdir -p /state && chown 1000:1000 /state
COPY router.py /router.py
USER 1000:1000
HEALTHCHECK --interval=10s --timeout=4s --retries=3 CMD ["python","-c","import os,time;assert time.time()-os.stat('/tmp/healthy').st_mtime<30"]
ENTRYPOINT ["python","-B","/router.py"]
