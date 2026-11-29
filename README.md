# StorySpark AI

StorySpark turns learning objectives into illustrated stories, narrated videos, comics and activities for children. The application combines React, FastAPI, PostgreSQL, Veloura on n8n, Piper narration and a local shot-direction model.

## Restore your installation

Install Docker Desktop with Linux containers. Download or clone this repository. Copy your separately backed-up private recovery file to **.env** next to docker-compose.yml. Open a terminal in this folder and run:

```sh
docker compose up --build -d
docker compose ps -a
```

The first build requires internet access for images, packages and checksum-verified voice downloads. The init and voices containers should exit successfully. Open the website at http://127.0.0.1:8000 and n8n at http://127.0.0.1:5678. On a fresh n8n installation, complete owner setup locally. Use available local ports 8000 and 5678. Running the same ports alongside an older installation will cause a conflict.

## Credentials and workflow exports

The six Veloura Groq operations use the bundled native node under n8n/custom. Select its Header Auth credential in the n8n node editor. Provider authorization is attached by n8n to the fixed Groq endpoint. Other provider and webhook nodes also use saved n8n credentials. Workflow JSON contains the credential references. Export only the current workflow when sharing; do not share credential exports, execution data or historical workflows.

The recovery .env holds application secrets, encrypted n8n credential records and their matching encryption key. Keep it in a password manager or encrypted offline backup. It grants access to the providers. The example file lists the settings. A blank example alone cannot restore an owner's credentials. On a fresh volume the init service imports the encrypted records and publishes Veloura. Later starts reuse that volume. Refresh your private backup after rotating credentials.

## What a restore includes

A fresh install provides the application, workflows and renderer model. PostgreSQL users, story history, learner progress, previously generated media and n8n execution history are stored in Docker volumes. Back those up separately if you need the same data on a replacement machine. Live generation depends on valid provider accounts, quota and SMTP configuration.
