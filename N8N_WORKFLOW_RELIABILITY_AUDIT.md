# Veloura workflow reliability audit

December 2, 2026 · Local StorySpark Docker environment

## Scope and baseline

The published Veloura export and Desktop export matched on nodes, connections and settings before changes. Veloura was the only active workflow among 14 installed workflows. Inactive work copies, sandbox flows and unrelated workflows were excluded from deployment.
The website responded at http://127.0.0.1:8000/. PostgreSQL was healthy. Docker listed n8n, the media renderer, Piper and the sharp runner as running. The active webhook was verified after deployment by its authentication response.
The inventory preserves original prompts and code. Identifiers for credential records and provider accounts are omitted. Runtime observations contain key names and binary field names only.

## Evidence and counts

- 104 nodes, 116 connections and 10 nodes matched the prompt/configuration scan. Native operation prompt sources are listed under their owners. This scan counts nodes with prompt indicators, not every individual message.
- Retained Veloura production webhook records: 15. By status: crashed 1, error 13, success 1. The separate error-handler successes are excluded. Successful execution payload retention is disabled, so these counts are a retained sample.
- 5 issues fixed in 5 modified node configurations. The historical incident findings are listed with each affected node. Six local workflow checks passed including the two new contract suites. The native Validation2 operation was also corrected after the export-based pass.
- New live validation: the authorized user was authenticated and Nora and the Park Cleanup (ages 5–7) was saved. The account limit blocked dispatch. A new 7–11 test and end-to-end results are pending.

## Recovery and remaining risks

Existing same-execution provider recovery retries transient planner, character and comic failures. Visual redraw retries the affected scene rather than regenerating the rest of that execution. The verifier still blocks confirmed contradictions. Provider moderation refusals remain terminal and credential-backed integrations are preserved.
A durable cross-execution checkpoint for resuming image, narration or render after terminal failure remains open. The app retry starts a new job. Workflow graph success retention policy also means full successful node-by-node input/output evidence is unavailable from historical records.
Controlled HTTP 429, bad authentication, long quota, malformed JSON, missing image and invalid reference checks were exercised with local fixtures. Dedicated real interruption, advanced renderer recovery, concurrent idempotency and end-to-end provider failure injection are pending.

## Additional technical evidence

- Backend regression suite 42/42 passed. Website, n8n and Piper returned HTTP 200. The live renderer accepted a TCP connection on port 5001. PostgreSQL queries and the container health check passed.
- Six workflow areas were changed in this audit. Five were node configurations and one was a native operation. The official provider documentation distinguishes the Groq organization token limit from the website account cap. [Groq rate limits](https://console.groq.com/docs/rate-limits)
- The blocked Nora draft produced zero new executions and no artifacts. The account was at 10 generation jobs in 24 hours. Earliest rolling slot observed was around 20:35 Pakistan time, subject to other generation requests.

## Individual node records

### 1. Groq Chat Model2

- **Type and execution settings** `@n8n/n8n-nodes-langchain.lmChatGroq` · `{"typeVersion": 1}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** Basic LLM Chain [ai_languageModel 0 -> 0]
- **Expected input** Upstream messages and linked AI engine context
- **Expected output** Provider completion and usage passed to the agent or chain.
- **Credential reference types** groqApi
- **Expression references** No literal cross-node selector found.
- **Actual input source** Basic LLM Chain
- **Actual output** JSON keys isArtificialRecoveredEventItem, response, tokenUsage · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "model": "openai/gpt-oss-120b",
  "options": {
    "maxTokensToSample": 16000
  }
}
```

### 2. Generate Character Reference Image1

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "maxTries": 3, "waitBetweenTries": 5000}`
- **Configured input** Extract Characters for Reference Images [main 0 -> 0]
- **Configured output** Convert to Binary Image [main 0 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Extract Characters for Reference Images
- **Actual output** JSON keys errors, isArtificialRecoveredEventItem, messages, result, success · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "https://api.cloudflare.com/client/v4/accounts/[redacted]/ai/run/@cf/black-forest-labs/flux-1-schnell",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth",
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={{ JSON.stringify({\n  prompt: $json.reference_prompt,\n  steps: 4\n}) }}",
  "options": {
    "batching": {
      "batch": {
        "batchSize": 1,
        "batchInterval": 10000
      }
    },
    "response": {
      "response": {
        "responseFormat": "json"
      }
    },
    "timeout": 50000
  }
}
```

### 3. Merge1

- **Type and execution settings** `n8n-nodes-base.merge` · `{"typeVersion": 3.2}`
- **Configured input** Generate Final Scene (3 refs) [main 0 -> 2], Generate Final Scene (1 ref) [main 0 -> 0], Generate Final Scene (2 refs) [main 0 -> 1]
- **Configured output** Convert Final Scene to Binary1 [main 0 -> 0]
- **Expected input** Streams from populated input slots
- **Expected output** Combined or appended items according to merge mode.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Generate Final Scene (1 ref), Generate Final Scene (2 refs)
- **Actual output** JSON keys _regen_attempt, characters, educational_concept, isArtificialRecoveredEventItem, location, reference_image_count, scene_id, scene_number, scene_prompt, scene_prompt_length, title · binary data, input_image_0, input_image_1 · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "numberInputs": 3
}
```

### 4. Merge

- **Type and execution settings** `n8n-nodes-base.merge` · `{"typeVersion": 3.2}`
- **Configured input** Build Character Reference Map [main 0 -> 1], Validation2 [main 0 -> 0]
- **Configured output** Split Scenes [main 0 -> 0]
- **Expected input** Streams from populated input slots
- **Expected output** Combined or appended items according to merge mode.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Character Reference Map, Validation2
- **Actual output** JSON keys data, fact_fix, isArtificialRecoveredEventItem, status · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "mode": "chooseBranch"
}
```

### 5. Verify All Scenes Generated

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Still Checking? [main 1 -> 0]
- **Configured output** SS Progress: scenes drawn [main 0 -> 0], Merge Images + Narration [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Split Scenes
- **Actual input source** Still Checking?
- **Actual output** JSON keys _any_pending, _any_retry, _attempt, _check_note, _loops, _problems, _status, _wait_seconds, characters, decision_evidence_visible, educational_concept, location, scene_id, scene_number, title · binary image · executions 1295, 1299, 1302, 1307, 1310, 1327, 1329
- **Finding** 1302, 1307, 1327 and 1329 terminated here. Missing media and confirmed visual problems block delivery. Pending checks can become explicitly unverified, which is distinct from passing review.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const items = $input.all();\n\n// Every scene that came out of Split Scenes must have produced an image.\nconst expected = $('Split Scenes').all().map(i => i.json.scene_id);\nconst received = items.map(i => i.json.scene_id);\n\nconst missing = expected.filter(id => !received.includes(id));\nconst noImage = items\n  .filter(i => !i.binary || !i.binary.image || !i.binary.image.data)\n  .map(i => i.json.scene_id);\n\nif (missing.length > 0 || noImage.length > 0) {\n  throw new Error(\n    `Scene image check FAILED. Expected ${expected.length} scenes (${expected.join(', ')}), ` +\n    `got ${received.length}. Missing: ${missing.join(', ') || 'none'}. ` +\n    `Present but without image: ${noImage.join(', ') || 'none'}.`\n  );\n}\n\nconst rejected = items.filter(({json}) => !['ok', 'accepted_unchecked'].includes(json._status) || json._problems?.length);\nif (new Set(received).size !== received.length || received.some(id => !expected.includes(id))) {\n  throw new Error('Scene review failed: duplicate or unexpected scene.');\n}\nif (rejected.length) {\n  const details = rejected.map(({json}) => json.scene_id + ': ' +\n    ((json._problems || []).map(p => p.detail || p.type).join(', ') || json._check_note || 'unverified'));\n  throw new Error('Visual review blocked rendering. ' + details.join(' | ').slice(0, 900));\n}\nreturn items;"
}
```

### 6. Convert Final Scene to Binary1

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Merge1 [main 0 -> 0]
- **Configured output** Check Pictures [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Merge1
- **Actual output** JSON keys characters, educational_concept, isArtificialRecoveredEventItem, location, scene_id, scene_number, title · binary image · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Malformed or empty responses could surface an unhelpful parse error or leak a raw provider response.
- **Cause and modification** Code assumed a JSON file containing base64 image data and labeled every output JPEG. Check JSON, image presence and JPEG, PNG or WebP signature. Report the failing scene and label the actual format.
- **Validation and status** Malformed, missing, wrong signature and PNG fixtures. Full decode is left to the downstream image processor. Partially passed. New end-to-end run pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const items = $input.all();\nconst results = [];\n\nfor (let i = 0; i < items.length; i++) {\n  const item = items[i];\n\n  const buffer = await this.helpers.getBinaryDataBuffer(i, 'data');\n  const responseText = buffer.toString('utf8');\n  const response = JSON.parse(responseText);\n\n  const base64Image = response?.result?.image;\n\n  if (!base64Image) {\n    throw new Error(`No image found in Cloudflare response for scene \"${item.json.scene_id}\": ${responseText}`);\n  }\n\n  results.push({\n    json: {\n      scene_id: item.json.scene_id,\n      scene_number: item.json.scene_number,\n      title: item.json.title,\n      location: item.json.location,\n      characters: item.json.characters,\n      educational_concept: item.json.educational_concept\n    },\n    binary: {\n      image: {\n        data: base64Image,\n        mimeType: 'image/jpeg',\n        fileName: `${item.json.scene_id}_final.jpg`\n      }\n    }\n  });\n}\n\nreturn results;"
}
```

### 7. Generate Final Scene (3 refs)

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "waitBetweenTries": 700}`
- **Configured input** Route by Reference Count [main 2 -> 0]
- **Configured output** Merge1 [main 0 -> 2]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** No execution payload retained.
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "https://api.cloudflare.com/client/v4/accounts/[redacted]/ai/run/@cf/black-forest-labs/flux-2-klein-4b",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth",
  "sendBody": true,
  "contentType": "multipart-form-data",
  "bodyParameters": {
    "parameters": [
      {
        "name": "=prompt",
        "value": "={{ $json.scene_prompt }}"
      },
      {
        "name": "width",
        "value": "1024"
      },
      {
        "name": "height",
        "value": "1024"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_0",
        "inputDataFieldName": "input_image_0"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_1",
        "inputDataFieldName": "input_image_1"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_2",
        "inputDataFieldName": "input_image_2"
      }
    ]
  },
  "options": {
    "batching": {
      "batch": {
        "batchSize": 1,
        "batchInterval": 2000
      }
    },
    "response": {
      "response": {
        "responseFormat": "file"
      }
    },
    "timeout": 80000
  }
}
```

### 8. Generate Final Scene (1 ref)

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "maxTries": 3, "waitBetweenTries": 700}`
- **Configured input** Route by Reference Count [main 0 -> 0]
- **Configured output** Merge1 [main 0 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Route by Reference Count
- **Actual output** JSON keys _regen_attempt, characters, educational_concept, isArtificialRecoveredEventItem, location, reference_image_count, scene_id, scene_number, scene_prompt, scene_prompt_length, title · binary data, input_image_0 · executions 1295, 1299, 1301, 1302, 1327
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "https://api.cloudflare.com/client/v4/accounts/[redacted]/ai/run/@cf/black-forest-labs/flux-2-klein-4b",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth",
  "sendBody": true,
  "contentType": "multipart-form-data",
  "bodyParameters": {
    "parameters": [
      {
        "name": "=prompt",
        "value": "={{ $json.scene_prompt }}"
      },
      {
        "name": "width",
        "value": "1024"
      },
      {
        "name": "height",
        "value": "1024"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_0",
        "inputDataFieldName": "input_image_0"
      }
    ]
  },
  "options": {
    "batching": {
      "batch": {
        "batchSize": 1,
        "batchInterval": 2000
      }
    },
    "response": {
      "response": {
        "responseFormat": "file"
      }
    }
  }
}
```

### 9. Generate Final Scene (2 refs)

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "waitBetweenTries": 700}`
- **Configured input** Route by Reference Count [main 1 -> 0]
- **Configured output** Merge1 [main 0 -> 1]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Route by Reference Count
- **Actual output** JSON keys _regen_attempt, characters, educational_concept, location, reference_image_count, scene_id, scene_number, scene_prompt, scene_prompt_length, title · binary data, input_image_0, input_image_1 · executions 1295, 1299, 1302, 1305, 1307, 1310, 1327, 1329
- **Finding** 1305 was an HTTP 400 provider moderation refusal. Retrying the same input blindly would repeat a permanent refusal. Current provider response is allowed to stop the branch.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "https://api.cloudflare.com/client/v4/accounts/[redacted]/ai/run/@cf/black-forest-labs/flux-2-klein-4b",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth",
  "sendBody": true,
  "contentType": "multipart-form-data",
  "bodyParameters": {
    "parameters": [
      {
        "name": "=prompt",
        "value": "={{ $json.scene_prompt }}"
      },
      {
        "name": "width",
        "value": "1024"
      },
      {
        "name": "height",
        "value": "1024"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_0",
        "inputDataFieldName": "input_image_0"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_1",
        "inputDataFieldName": "input_image_1"
      }
    ]
  },
  "options": {
    "batching": {
      "batch": {
        "batchSize": 1,
        "batchInterval": 3000
      }
    },
    "response": {
      "response": {
        "responseFormat": "file"
      }
    },
    "timeout": 50000
  }
}
```

### 10. Route by Reference Count

- **Type and execution settings** `n8n-nodes-base.switch` · `{"typeVersion": 3.4}`
- **Configured input** Prepare Scene Reference Images [main 0 -> 0], Prepare Regeneration [main 0 -> 0]
- **Configured output** Generate Final Scene (1 ref) [main 0 -> 0], Generate Final Scene (2 refs) [main 1 -> 0], Generate Final Scene (3 refs) [main 2 -> 0]
- **Expected input** Incoming item evaluated against configured rules
- **Expected output** Original item on its matching output.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Prepare Regeneration, Prepare Scene Reference Images
- **Actual output** JSON keys _regen_attempt, characters, educational_concept, isArtificialRecoveredEventItem, location, reference_image_count, scene_id, scene_number, scene_prompt, scene_prompt_length, title · binary input_image_0, input_image_1 · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1327, 1329
- **Finding** Outputs 0, 1 and 2 map to one, two and three references. This audit aligns the source with those exact routes.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "rules": {
    "values": [
      {
        "conditions": {
          "options": {
            "caseSensitive": true,
            "leftValue": "",
            "typeValidation": "loose",
            "version": 3
          },
          "conditions": [
            {
              "id": "672dd122-958b-4039-8126-46a5c0102dba",
              "leftValue": "={{ $json.reference_image_count }}",
              "rightValue": "1",
              "operator": {
                "type": "string",
                "operation": "equals",
                "name": "filter.operator.equals"
              }
            }
          ],
          "combinator": "and"
        },
        "renameOutput": true,
        "outputKey": "   1_ref"
      },
      {
        "conditions": {
          "options": {
            "caseSensitive": true,
            "leftValue": "",
            "typeValidation": "loose",
            "version": 3
          },
          "conditions": [
            {
              "id": "d1f46a1f-b12c-4522-bc96-85f60b034b35",
              "leftValue": "={{ $json.reference_image_count }}",
              "rightValue": "2",
              "operator": {
                "type": "string",
                "operation": "equals",
                "name": "filter.operator.equals"
              }
            }
          ],
          "combinator": "and"
        },
        "renameOutput": true,
        "outputKey": "2_refs"
      },
      {
        "conditions": {
          "options": {
            "caseSensitive": true,
            "leftValue": "",
            "typeValidation": "loose",
            "version": 3
          },
          "conditions": [
            {
              "id": "e2a2cda7-10f2-43ab-b30f-4143a8f496a7",
              "leftValue": "={{ $json.reference_image_count }}",
              "rightValue": "3",
              "operator": {
                "type": "string",
                "operation": "equals",
                "name": "filter.operator.equals"
              }
            }
          ],
          "combinator": "and"
        },
        "renameOutput": true,
        "outputKey": "3_refs"
      }
    ]
  },
  "looseTypeValidation": true,
  "options": {}
}
```

### 11. Prepare Scene Reference Images

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Build Scene Reference + Prompt [main 0 -> 0]
- **Configured output** Route by Reference Count [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Scene Reference + Prompt
- **Actual output** JSON keys characters, educational_concept, isArtificialRecoveredEventItem, location, reference_image_count, scene_id, scene_number, scene_prompt, title · binary input_image_0, input_image_1 · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1327, 1329
- **Finding** The node allowed four references although the switch exposes three routes.
- **Cause and modification** Provider capacity and application routing used different limits. Require one to three references, matching the actual switch branches.
- **Validation and status** Static route verification and four-character rejection before image preparation. Partially passed. New end-to-end run pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const sharp = require('sharp');\n\nconst characterImageItems = $('Prepare Character Images').all();\n\n// Build a lookup: character_id -> binary image data\nconst imageLookup = {};\nfor (const item of characterImageItems) {\n  const charId = item.json?.character_id;\n  if (charId && item.binary?.data) {\n    imageLookup[charId] = item.binary.data;\n  }\n}\n\nconst MAX_DIMENSION = 512;\nconst items = $input.all();\nconst results = [];\n\nfor (const item of items) {\n  const scene = item.json;\n  const characterIds = scene.characters || [];\n\n  if (characterIds.length > 4) {\n    throw new Error(\n      `Scene \"${scene.scene_id}\" has ${characterIds.length} characters, but @cf/black-forest-labs/flux-2-klein-4b supports a maximum of 4 reference images.`\n    );\n  }\n\n  const binary = {};\n\n  for (let i = 0; i < characterIds.length; i++) {\n    const charId = characterIds[i];\n    const refBinary = imageLookup[charId];\n\n    if (!refBinary) {\n      throw new Error(\n        `Scene \"${scene.scene_id}\" needs a master reference image for character_id \"${charId}\", but none was found.`\n      );\n    }\n\n    // Cloudflare requires all input reference images to be smaller than 512x512\n    const sourceBuffer = Buffer.from(refBinary.data, 'base64');\n    const resizedBuffer = await sharp(sourceBuffer)\n      .resize({\n        width: MAX_DIMENSION,\n        height: MAX_DIMENSION,\n        fit: 'inside',\n        withoutEnlargement: true\n      })\n      .jpeg()\n      .toBuffer();\n\n    binary[`input_image_${i}`] = {\n      data: resizedBuffer.toString('base64'),\n      mimeType: 'image/jpeg',\n      fileName: `${charId}_ref_${i}.jpg`\n    };\n  }\n\n  results.push({\n    json: {\n      scene_id: scene.scene_id,\n      scene_number: scene.scene_number,\n      title: scene.title,\n      location: scene.location,\n      characters: characterIds,\n      educational_concept: scene.educational_concept,\n      scene_prompt: scene.scene_prompt,\n      scene_redraw_core: scene.scene_redraw_core,\n      reference_image_count: characterIds.length\n    },\n    binary\n  });\n}\n\nreturn results;"
}
```

### 12. Build Scene Reference + Prompt

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Split Scenes [main 0 -> 0]
- **Configured output** Prepare Scene Reference Images [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Split Scenes
- **Actual output** JSON keys characters, educational_concept, isArtificialRecoveredEventItem, location, reference_image_count, reference_images, scene_id, scene_number, scene_prompt, scene_prompt_length, title · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "//Build Scene Reference + Prompt\nconst referenceMapItem = $('Build Character Reference Map').first().json;\nconst referenceMap = referenceMapItem?.character_reference_map || {};\n\n// Look up each character's display name and body shape from the Character Bible.\n// Falls back to the character_id only if the bible cannot be read.\nlet bibleLookup = {};\ntry {\n  const bible = $('Validation1').first().json?.data?.character_bible || [];\n  for (const c of bible) {\n    if (c?.character_id) {\n      bibleLookup[c.character_id] = {\n        name: c.name,\n        shape: c.visual_traits?.body_shape,\n        summary: c.visual_identity_summary\n      };\n    }\n  }\n} catch (e) {\n  bibleLookup = {};\n}\n\n// ---------- NEW: optional per-scene fields \"must_show\" / \"must_not_show\" from the story planner ----------\n// They are read from the scene itself, or (if \"Split Scenes\" drops them) found by scene_id in the planner output.\n// If the planner does not send them, nothing changes: the prompt is built exactly as before.\nconst asText = (v) => Array.isArray(v) ? v.map((x) => String(x || '').trim()).filter(Boolean).join(\", \") : String(v || \"\").trim();\nconst extrasById = {};\n(function findExtras() {\n  for (const n of ['Validation2', 'Validation1', 'Validation', 'Story Planner']) {\n    let root;\n    try { root = $(n).first().json; } catch (e) { continue; }\n    (function walk(o, d) {\n      if (!o || d > 7 || typeof o !== 'object') return;\n      if (Array.isArray(o)) { o.forEach((v) => walk(v, d + 1)); return; }\n      if (o.scene_id && (o.must_show || o.must_not_show) && !extrasById[o.scene_id]) {\n        extrasById[o.scene_id] = { must_show: asText(o.must_show), must_not_show: asText(o.must_not_show) };\n      }\n      Object.values(o).forEach((v) => walk(v, d + 1));\n    })(root, 0);\n  }\n})();\n\n// ---------- NEW: recurring objects with a fixed look (from the story planner), e.g. {name: \"recycling bin\", look: \"blue wheelie bin with white recycling arrows\"} ----------\nlet recurringObjects = [];\ntry {\n  const p = $('Validation').first().json?.data;\n  recurringObjects = p?.recurring_objects || [];\n} catch (e) { /* fine */ }\nif (!recurringObjects.length) {\n  try { recurringObjects = $('Story Planner').first().json?.output?.recurring_objects || []; } catch (e) { /* fine */ }\n}\nrecurringObjects = (Array.isArray(recurringObjects) ? recurringObjects : []).filter((o) => o && o.name && o.look);\nconst places = (() => { try { return $('Validation').first().json.data.location_designs || []; } catch { return []; } })();\nfunction settingFor(location) {\n  const name = String(location || '').trim();\n  const design = places.find(place => String(place.name).trim().toLowerCase() === name.toLowerCase());\n  return design ? name + ', ' + design.look : name;\n}\n\nconst MAX_PROMPT_LENGTH = 875;\n\nconst DANGLING = new Set([\"the\",\"a\",\"an\",\"and\",\"or\",\"of\",\"with\",\"to\",\"in\",\"on\",\"at\",\"across\",\"by\",\"for\",\"from\",\"into\",\"over\",\"under\",\"near\",\"while\",\"as\",\"that\",\"which\",\"his\",\"her\",\"their\",\"its\"]);\n\nfunction clean(text) {\n  return String(text || \"\").replace(/\\s+/g, \" \").trim().replace(/[.\\s]+$/, \"\");\n}\n\n// ---------- NEW: words about speech or writing must not reach the picture prompt ----------\n// The image model draws what the prompt describes: quoted words, \"says ...\", \"speech bubble\", \"sign reading ...\" made it paint\n// speech bubbles with garbled letters inside the picture. The words of the story are added later as real text by the comic pages.\nfunction noText(value) {\n  let t = String(value || \"\");\n  t = t.replace(/[\"“][^\"”]*[\"”]/g, \" \");                                                             // quoted words\n  t = t.replace(/\\b(?:an?|the)?\\s*(?:\\w+\\s+)?(?:speech|thought|word)\\s+(?:bubbles?|balloons?)(?:\\s+(?:above|over|beside|next to|near)\\s+(?:her|his|its|their|the|a)?\\s*\\w*)?/gi, \" \");   // speech bubbles\n  t = t.replace(/\\b(?:reading|saying|that says|that reads|with the words?)\\s+[A-Z][\\w'!?-]*(?:\\s+[A-Z][\\w'!?-]*){0,3}/g, \" \");   // what a sign says\n  t = t.replace(/\\b(?:an?|the)?\\s*(?:\\w+\\s+)?(?:signs?|signboards?|banners?|posters?|labels?)\\b/gi, \" \");           // the sign / banner itself\n  t = t.replace(/\\b(?:says?|said|asks?|asked|replies|replied|tells?|told|explains?|answers?|answered|shouts?|whispers?|calls out)\\b(?:\\s+(?:to|that)\\b)?(?:(?!\\b(?:while|and|as|but)\\b)[^,.;:])*/gi, \"talks \");   // reported speech\n  const parts = t.split(/(,|;|\\.\\s)/);                                                                             // drop any small phrase that still talks about words or writing\n  let out = \"\";\n  for (let i = 0; i < parts.length; i += 2) {\n    const phrase = parts[i] || \"\", sep = parts[i + 1] || \"\";\n    if (/\\b(dialogue|captions?|texts?|words?|letters?|writing|written|quotes?|quoted)\\b/i.test(phrase)) continue;\n    out += phrase + sep;\n  }\n  return out.replace(/\\s+/g, \" \").replace(/\\b(?:with|and|while|next to|near|beside|by|on|at|under|above|over|holds?|holding|carrying|carries)\\s+(?=(?:and|while|as|but)\\b|[,.;]|$)/gi, \"\").replace(/\\s+,/g, \",\").replace(/,\\s*,/g, \",\").replace(/^[,;.\\s]+|[,;\\s]+$/g, \"\").trim();\n}\n\nfunction clip(text, max) {\n  const t = clean(text);\n  if (t.length <= max) return t;\n  const cut = t.slice(0, max);\n\n  const lastComma = cut.lastIndexOf(\",\");\n  let result;\n  if (lastComma > max * 0.4) {\n    result = cut.slice(0, lastComma);\n  } else {\n    const lastSpace = cut.lastIndexOf(\" \");\n    result = lastSpace > max * 0.4 ? cut.slice(0, lastSpace) : cut;\n  }\n\n  const words = result.replace(/[.,;:\\s]+$/, \"\").split(\" \");\n  while (words.length > 1 && DANGLING.has(words[words.length - 1].toLowerCase())) {\n    words.pop();\n  }\n  return words.join(\" \").replace(/[.,;:\\s]+$/, \"\");\n}\n\nfunction shortShape(text, max) {\n  const t = clean(text);\n  if (!t) return \"\";\n  const firstPhrase = t.split(/,| with | and | that | who | which |;/i)[0].trim();\n  return clip(firstPhrase, max);\n}\n\nfunction buildPrompt(scene, characterIds) {\n  scene = { ...scene, story_action: noText(scene.story_action), visual_description: noText(scene.visual_description) };\n  const location = clean(scene.location) || \"an outdoor setting\";\n  const count = characterIds.length;\n  const shapeMax = count >= 4 ? 20 : 35;\n\n  const sumMax = count >= 3 ? 46 : 60;\n  const cast = characterIds.map((id, i) => {\n    const info = bibleLookup[id] || {};\n    const label = clip(info.name || id, 24);\n    const shape = shortShape(info.shape, shapeMax);\n    const traits = shortShape(info.summary || '', sumMax) || shape;   // first clean phrase of the description\n    return traits ? `${label} (image ${i}, ${traits})` : `${label} (image ${i})`;\n  }).join(\"; \");\n\n  const extras = extrasById[scene.scene_id] || {};\n  const mustShow = noText(asText(scene.must_show) || extras.must_show || \"\");\n  const mustNot = asText(scene.must_not_show) || extras.must_not_show || \"\";\n\n  const sceneText = [scene.story_action, scene.visual_description, mustShow].join(' ').toLowerCase();\n  const visibleProps = recurringObjects.filter(({name}) => {\n    const words = clean(name).toLowerCase().match(/[a-z0-9]+/g) || [];\n    const noun = words.at(-1);\n    const sceneWords = sceneText.match(/[a-z0-9]+/g) || [];\n    return noun && (sceneWords.includes(noun) || sceneWords.includes(noun + 's') ||\n      (noun.endsWith('s') && sceneWords.includes(noun.slice(0, -1))));\n  });\n  const props = visibleProps.length ? visibleProps : recurringObjects.length === 1 ? recurringObjects : [];\n  const design = props.slice(0, 2).map(o => clip(o.name, 28) + ': ' + clip(o.look, 60)).join('; ');\n  const core = [\n    \"Single wordless 2D illustration, one instant and one pose per character\",\n    \"Depict: \" + clip(scene.story_action, 130),\n    mustShow && (\"Show: \" + clip(mustShow, 85)),\n    design && (\"Prop designs when visible: \" + design),\n    cast && (\"Reference cast, each once: \" + cast),\n    \"Visible setting: \" + clip(settingFor(location), 85),\n  ].filter(Boolean).join(\". \");\n  const full = [core, \"No writing, labels or speech bubbles\", mustNot && (\"Exclude \" + clip(mustNot, 45)),\n    clip(scene.visual_description, 135)].filter(Boolean).join(\". \");\n  return { prompt: clip(full, MAX_PROMPT_LENGTH), core };\n}\n\nconst items = $input.all();\n\nreturn items.map(item => {\n  const scene = item.json;\n  const characterIds = scene.characters || [];\n\n  const referenceImages = [];\n  const missingCharacters = [];\n\n  for (const charId of characterIds) {\n    const refImage = referenceMap[charId];\n    if (refImage) {\n      referenceImages.push(refImage);\n    } else {\n      missingCharacters.push(charId);\n    }\n  }\n\n  if (missingCharacters.length > 0) {\n    throw new Error(`Scene \"${scene.scene_id}\" references character_id(s) with no master reference image: ${missingCharacters.join(\", \")}`);\n  }\n\n  if (referenceImages.length > 4) {\n    throw new Error(`Scene \"${scene.scene_id}\" has ${referenceImages.length} characters, but flux-2-klein-4b supports a maximum of 4 reference images per request.`);\n  }\n\n  const { prompt: scenePrompt, core: sceneRedrawCore } = buildPrompt(scene, characterIds);\n\n  return {\n    json: {\n      scene_id: scene.scene_id,\n      scene_number: scene.scene_number,\n      title: scene.title,\n      location: scene.location,\n      characters: characterIds,\n      educational_concept: scene.educational_concept,\n      scene_prompt: scenePrompt,\n      scene_redraw_core: sceneRedrawCore,\n      scene_prompt_length: scenePrompt.length,\n      reference_image_count: referenceImages.length,\n      reference_images: referenceImages\n    }\n  };\n});"
}
```

### 13. Build Character Reference Map

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Prepare Character Images [main 0 -> 0]
- **Configured output** SS Progress: characters ready [main 0 -> 0], Merge [main 0 -> 1]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Prepare Character Images
- **Actual input source** Prepare Character Images
- **Actual output** JSON keys character_reference_map, isArtificialRecoveredEventItem · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const items = $('Prepare Character Images').all();\n\nconst referenceMap = {};\n\nfor (const item of items) {\n  const characterId = item.json?.character_id;\n  const binary = item.binary?.data;\n\n  if (!characterId || !binary || !binary.data) {\n    // Skip any character whose reference image failed to generate\n    continue;\n  }\n\n  const mimeType = binary.mimeType || 'image/jpeg';\n  referenceMap[characterId] = `data:${mimeType};base64,${binary.data}`;\n}\n\nreturn [\n  {\n    json: {\n      character_reference_map: referenceMap\n    }\n  }\n];"
}
```

### 14. Structured Output Parser1

- **Type and execution settings** `@n8n/n8n-nodes-langchain.outputParserStructured` · `{"typeVersion": 1.3}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** Basic LLM Chain1 [ai_outputParser 0 -> 0]
- **Expected input** Agent-generated structured output
- **Expected output** JSON conforming to the declared schema or parser error.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Basic LLM Chain1
- **Actual output** JSON keys action, isArtificialRecoveredEventItem, response · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "schemaType": "manual",
  "inputSchema": "{\n  \"type\": \"object\",\n  \"properties\": {\n    \"character_bible\": {\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"object\",\n        \"properties\": {\n          \"character_id\": {\n            \"type\": \"string\"\n          },\n          \"name\": {\n            \"type\": \"string\"\n          },\n          \"role\": {\n            \"type\": \"string\"\n          },\n          \"description\": {\n            \"type\": \"string\"\n          },\n          \"visual_traits\": {\n            \"type\": \"object\",\n            \"properties\": {\n              \"body_shape\": {\n                \"type\": \"string\"\n              },\n              \"primary_color\": {\n                \"type\": \"string\"\n              },\n              \"secondary_color\": {\n                \"type\": \"string\"\n              },\n              \"face_features\": {\n                \"type\": \"string\"\n              },\n              \"clothing\": {\n                \"type\": \"string\"\n              },\n              \"accessories\": {\n                \"type\": \"string\"\n              }\n            },\n            \"required\": [\n              \"body_shape\",\n              \"primary_color\",\n              \"secondary_color\",\n              \"face_features\",\n              \"clothing\",\n              \"accessories\"\n            ]\n          },\n          \"personality\": {\n            \"type\": \"string\"\n          },\n          \"speaking_style\": {\n            \"type\": \"string\"\n          },\n          \"visual_identity_summary\": {\n            \"type\": \"string\"\n          },\n          \"consistency_rules\": {\n            \"type\": \"array\",\n            \"items\": {\n              \"type\": \"string\"\n            }\n          }\n        },\n        \"required\": [\n          \"character_id\",\n          \"name\",\n          \"role\",\n          \"description\",\n          \"visual_traits\",\n          \"personality\",\n          \"speaking_style\",\n          \"visual_identity_summary\",\n          \"consistency_rules\"\n        ]\n      }\n    }\n  },\n  \"required\": [\n    \"character_bible\"\n  ]\n}"
}
```

### 15. Basic LLM Chain1

- **Type and execution settings** `@n8n/n8n-nodes-langchain.chainLlm` · `{"typeVersion": 1.9, "onError": "continueErrorOutput"}`
- **Configured input** Structured Output Parser1 [ai_outputParser 0 -> 0], Groq Chat Model1 [ai_languageModel 0 -> 0], Validation [main 0 -> 0], Wait for Groq - character bible [main 0 -> 0]
- **Configured output** Validation1 [main 0 -> 0], Groq Recovery - character bible [main 1 -> 0]
- **Expected input** Prompt expressions and connected language model
- **Expected output** Generated text or parsed output when a parser is connected.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Validation, Wait for Groq - character bible
- **Actual output** JSON keys _groqWaitSeconds, data, error, isArtificialRecoveredEventItem, output, status · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** 1297 hit Groq token-per-minute throttling. Dedicated character recovery handles transient errors and retains the validated story plan inside the execution.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "promptType": "define",
  "text": "=You are a children's educational character designer. Create a locked Character Bible.\n\nWORLD: {{ $json.data.world }}\nTARGET AGE: {{ $json.data.target_age }}\nCHARACTERS: {{ JSON.stringify($json.data.characters_needed) }}\nSTORY TOPIC: {{ $json.data.topic }}\nSTORY QUESTION: {{ $json.data.adventure_question }}\nSTORY OBJECTS: {{ JSON.stringify($json.data.recurring_objects) }}\n\nRules:\n- One entry per character above. Keep the exact names and roles. Do not add, remove, rename or merge characters.\n- character_id: lowercase snake_case.\n- Every character must look clearly different from the others by hair, colours and clothing (not by age or size, unless one of them is an adult).\n- AGE AND SIZE: pupils, friends, classmates and siblings are CHILDREN of the target age. Draw every child with the same child proportions: head about one quarter of the body height, short arms and legs, and the SAME cartoon style as the other children. All children are about the same height (at most one head of difference). Only a teacher, parent, mentor, coach or other grown-up role is an ADULT. An adult is about 1.4 times as tall as a child, in the same cartoon style.\n- GENDER: decide whether each character is a girl, boy, woman or man. If CHARACTERS does not say it, decide from the name and the role. Keep it the same in every field and use the same pronoun everywhere.\n- description: start with the gender and the age group in exactly this form: girl, child: ...  or  boy, child: ...  or  woman, adult: ...  or  man, adult: ...  Then one short sentence about the character.\n- body_shape: say child or adult, then head size, arm length, leg length, feet, and the height compared with the other characters (children: the same height as the other children).\n- clothing: every garment with exact colour and length (e.g. yellow knee-length dress). Never write vague words like outfit.\n- accessories: for each prop, say exactly how and where it is held or worn (e.g. small telescope held low in one hand at her side). No prop may be held in front of the face or cover any part of it.\n- consistency_rules: list the fixed traits that never change: exact clothing, body proportions, how each prop is held.\n- Keep all text short and suited to the target age.\n- A character's description may say what they want, fear or lose. That is the STORY. Never turn it into clothing, a toy, a bag, a badge, a pattern or any prop the character holds or wears.\n- Accessories must be plain everyday items that have nothing to do with the story topic, the story question, the story objects, or anything a character wants. If no such item exists, write \"none\".\n- Never use the story's main object, food, animal or place as an accessory, clothing pattern, toy, plush, badge or satchel.\n- visual_identity_summary and consistency_rules must not mention any such item.\n\nReturn ONLY this JSON, no markdown, no explanations:\n{\"character_bible\":[{\"character_id\":\"\",\"name\":\"\",\"role\":\"\",\"description\":\"\",\"visual_traits\":{\"body_shape\":\"\",\"primary_color\":\"\",\"secondary_color\":\"\",\"face_features\":\"\",\"clothing\":\"\",\"accessories\":\"\"},\"personality\":\"\",\"speaking_style\":\"\",\"visual_identity_summary\":\"\",\"consistency_rules\":[\"\"]}]}",
  "hasOutputParser": true,
  "batching": {}
}
```

### 16. Prepare Character Images

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Convert to Binary Image [main 0 -> 0]
- **Configured output** Build Character Reference Map [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Convert to Binary Image
- **Actual output** JSON keys character_id, isArtificialRecoveredEventItem · binary data · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const items = $input.all();\nreturn items.map(item => ({\n  json: { character_id: item.json.character_id },\n  binary: item.binary\n}));"
}
```

### 17. Split Scenes

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Merge [main 0 -> 0]
- **Configured output** SS Progress: drawing scenes [main 0 -> 0], Build Scene Reference + Prompt [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Merge
- **Actual output** JSON keys characters, educational_concept, isArtificialRecoveredEventItem, location, scene_id, scene_number, story_action, title, visual_description · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1327, 1329
- **Finding** Missing, duplicate or reordered scenes could advance into expensive media steps.
- **Cause and modification** The splitter only checked whether a list had a length. Enforce outline count, sequential IDs and numbers, and one to three distinct characters.
- **Validation and status** Valid scene, wrong ID, duplicate cast and four-character fixtures. Partially passed. New end-to-end run pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const input = $input.first().json;\n\nconst scenes = input.data?.scenes || [];\n\nif (!scenes.length) {\n  throw new Error(\"No scenes found in Validation2 output.\");\n}\n\nreturn scenes.map(scene => ({\n  json: {\n    scene_id: scene.scene_id,\n    scene_number: scene.scene_number,\n    title: scene.title,\n    location: scene.location,\n    characters: scene.characters,\n    story_action: scene.story_action,\n    visual_description: scene.visual_description,\n    educational_concept: scene.educational_concept\n  }\n}));"
}
```

### 18. Convert to Binary Image

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Generate Character Reference Image1 [main 0 -> 0]
- **Configured output** Prepare Character Images [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Extract Characters for Reference Images
- **Actual input source** Generate Character Reference Image1
- **Actual output** JSON keys character_id, isArtificialRecoveredEventItem, name, status · binary data · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const items = $input.all();\n\n// Get the original character information\n// from the previous node.\nconst characters = $('Extract Characters for Reference Images').all();\n\nreturn items.map((item, index) => {\n  const base64Image = item.json?.result?.image;\n\n  const character = characters[index]?.json ?? {};\n\n  if (!base64Image) {\n    return {\n      json: {\n        character_id: character.character_id ?? null,\n        name: character.name ?? null,\n        status: 'failed',\n        error: 'Cloudflare did not return result.image'\n      }\n    };\n  }\n\n  // Remove data URI prefix if one exists\n  const cleanBase64 = base64Image.includes(',')\n    ? base64Image.split(',')[1]\n    : base64Image;\n\n  const buffer = Buffer.from(cleanBase64, 'base64');\n\n  return {\n    json: {\n      character_id: character.character_id ?? null,\n      name: character.name ?? null,\n      status: 'success'\n    },\n\n    binary: {\n      data: {\n        data: buffer.toString('base64'),\n        mimeType: 'image/jpeg',\n        fileName: `${character.character_id ?? `character_${index + 1}`}.jpg`\n      }\n    }\n  };\n});"
}
```

### 19. Extract Characters for Reference Images

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Validation1 [main 0 -> 0]
- **Configured output** Generate Character Reference Image1 [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Validation
- **Actual input source** Validation1
- **Actual output** JSON keys character_id, isArtificialRecoveredEventItem, name, reference_prompt, removed_story_props · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ===== Extract Characters =====\n// Builds one reference-picture prompt per character from the Character Bible.\n// Objects that the STORY is about (taken from the story plan: title, topic, question, the thing a character\n// wants / loses / reaches for, recurring objects) are removed from the picture prompt.\n// Example: a fox in a story about grapes is not drawn holding grapes. Nothing here is specific to one story.\nconst characterBible = $input.first().json.data.character_bible;\n\n// ---- the story plan (if it cannot be read, nothing is removed)\nlet plan = {};\ntry { plan = $('Validation').first().json.data || {}; } catch (e) { plan = {}; }\n\nconst STOP = new Set((\n  'the and for who you are can how why his her him its our out has had was were not but all any one two ' +\n  'about after again also because before being could does doing each feel feels feeling from have into just kind like make makes more most only other over same should some story such than that their them then there these they this those through very want wants what when where which while with would your ' +\n  'curious friend main character protagonist helps learns learn listens everyone something things ' +\n  'red blue green yellow orange purple pink brown black white gray grey golden silver tiny small little big large long short bright soft'\n).split(/\\s+/));\nconst stem = (w) => w.replace(/ies$/, 'y').replace(/(ing|ed|es|s)$/, '').replace(/e$/, '');\nconst words = (text) => String(text || '').toLowerCase().replace(/[^a-z\\s]/g, ' ').split(/\\s+/).filter((w) => w.length >= 3 && !STOP.has(w));\n\n// names and species of the characters themselves are not story objects\nconst ownWords = new Set();\ncharacterBible.forEach((c) => words(String(c.name || '') + ' ' + String(c.character_id || '').replace(/_/g, ' ')).forEach((w) => ownWords.add(stem(w))));\n\n// what a character wants / loses / reaches for, from the plan's character descriptions\nconst GOAL = /\\b(?:wants?|needs?|loves?|likes?|seeks?|searche?s? for|looks? for|finds?|loses?|lost|wish(?:es)? for|dreams? of|hopes? for|reach(?:es)? for|chases?|misses?)\\s+(?:to\\s+\\w+\\s+)?(.+?)(?:[.,;]|$)/gi;\nconst goalText = [];\nfor (const c of plan.characters_needed || []) {\n  const t = String(c.description || '') + '. ' + String(c.role || '');\n  let m; GOAL.lastIndex = 0;\n  while ((m = GOAL.exec(t))) goalText.push(m[1]);\n}\nconst storyWords = new Set(\n  words([plan.title, plan.topic, plan.adventure_question, ...goalText, ...(plan.recurring_objects || []).map((o) => o.name)].join(' '))\n    .map(stem).filter((w) => w && !ownWords.has(w))\n);\nconst mentionsStory = (phrase) => words(phrase).some((w) => storyWords.has(stem(w)));\n\n// cut the summary into small phrases and drop those that mention a story object (the first phrase, the character itself, always stays)\nfunction dropStoryPhrases(summary) {\n  const parts = summary.split(/(,|;|\\band\\b|\\bwith\\b|\\bholding\\b|\\bcarrying\\b|\\bwearing\\b|\\bwhile\\b)/i);\n  let out = parts[0];\n  const dropped = [];\n  for (let i = 1; i < parts.length; i += 2) {\n    const sep = parts[i], phrase = parts[i + 1] || '';\n    if (mentionsStory(phrase)) { dropped.push(phrase.trim()); continue; }\n    out += sep + phrase;\n  }\n  return { text: out.replace(/\\s+,/g, ',').replace(/\\s+/g, ' ').trim(), dropped };\n}\n\nreturn characterBible.map((char) => {\n  const clean = (s) => String(s || '').replace(/[^\\x20-\\x7E]/g, ' ').replace(/\\s+/g, ' ').trim();\n  const r = dropStoryPhrases(clean(char.visual_identity_summary));\n  const accessoriesToIgnore = clean(char.visual_traits && char.visual_traits.accessories).split(/;|,|\\band\\b/i).map((s) => s.trim()).filter((s) => s && mentionsStory(s));\n  return {\n    json: {\n      character_id: char.character_id,\n      name: char.name,\n      removed_story_props: [...r.dropped, ...accessoriesToIgnore],\n      reference_prompt:\n        `Simple cartoon character. ${r.text}. ` +\n        (r.dropped.length || accessoriesToIgnore.length ? 'Both hands empty, holding nothing. ' : '') +\n        `Plain white background. Full body. Front-facing.`,\n    },\n  };\n});"
}
```

### 20. Validation2

- **Type and execution settings** `CUSTOM.velouraGroq` · `{"typeVersion": 1}`
- **Configured input** Basic LLM Chain [main 0 -> 0]
- **Configured output** Merge [main 0 -> 0], Prepare Phase 5 Input [main 0 -> 0]
- **Expected input** Item context and operation-specific JSON/binary
- **Expected output** Native operation emits transformed items, verification states, or fallback metadata.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Basic LLM Chain
- **Actual output** JSON keys data, fact_fix, isArtificialRecoveredEventItem, status · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** 1316 hit an 8,000-token completion limit and returned empty text. Existing tightened instructions and token budget are in place. Provider fact-check results are optional and can be skipped during cooldown.
- **Cause and modification** The brace-count heuristic treated braces inside quoted JSON strings as structure. Switched to actual JSON parsing for parsed or fenced input and explicit empty, truncated and invalid-scene diagnostics. Fact-check output must contain both arrays. HTTP 429 now leaves validated scenes intact without a second request during the same cooldown.
- **Validation and status** Partially passed. Fenced JSON with an unmatched literal brace, empty output, malformed JSON, null scene and single-request HTTP 429 fixtures passed. Published container bytes matched Desktop. New generation remains pending.

**Original parameters and prompt source**

```json
{
  "operation": "Validation2"
}
```

Native operation and prompt source in `n8n/custom/operations/Validation2.js`.

```js
module.exports = async function ($, $input, $runIndex, sendRequest) {
// ============================================================
// VALIDATION2  (scene validation + FACT CHECK AND FIX)
// 1) the original checks (JSON, characters, decision points) - unchanged
// 2) NEW: one Groq call reads all scenes and the story planner's KEY FACTS, finds statements that are
//    wrong or reversed (for example an item put into the wrong bin) and corrects ONLY the text fields:
//    story_action, visual_description, dialogue_or_narration, continuity.from_previous, continuity.sets_up_next.
//    Character ids, scene ids and the number of scenes are never touched.
//    If the fact check cannot run (rate limit, timeout) the scenes pass through unchanged.
//    A wrong key (401/403) or a missing model (404) stops the node on purpose, so you notice at once.
// ============================================================

// ===== SETTINGS =====
const FACT_CHECK = true;                    // false = skip the fact check (original behaviour)

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const FIX_MODEL = 'openai/gpt-oss-120b';    // the same model your comic planner uses
const FIX_TIMEOUT_MS = 40000;
const MAX_FIXES = 10;
// =====================

// ── Read the model's answer (parsed object or plain text) ──
const raw = $input.first().json;
let output = raw.output;

if (!output) {
  const t = String(raw.text || '').replace(/```json|```/gi, '').trim();
  const s = t.indexOf('{');
  const e = t.lastIndexOf('}');

  if (s === -1 || e === -1) {
    throw new Error('Validation FAILED: no JSON found. Output starts with: ' + t.slice(0, 200));
  }

  // If brackets do not balance, the model was cut off
  const opens = (t.match(/[{[]/g) || []).length;
  const closes = (t.match(/[}\]]/g) || []).length;
  if (opens !== closes) {
    throw new Error('Validation FAILED: output was CUT OFF (token limit). Raise Max Tokens in Groq Chat Model2 or shorten the text. Ends with: ' + t.slice(-150));
  }

  try {
    output = JSON.parse(t.slice(s, e + 1));
  } catch (err) {
    throw new Error('Validation FAILED: invalid JSON (' + err.message + '). Output ends with: ' + t.slice(-200));
  }
}

if (!output || !Array.isArray(output.scenes) || output.scenes.length < 1) {
  throw new Error("Validation FAILED: scenes missing or empty.");
}

const characterBible = $('Validation1').first().json.data.character_bible;
const validCharacterIds = characterBible.map(c => c.character_id.toLowerCase());

const required = ["scene_id", "scene_number", "title", "location", "characters", "story_action", "learning_objective", "educational_concept", "visual_description", "dialogue_or_narration", "decision_point"];

for (const scene of output.scenes) {

  // Fix small, harmless problems instead of failing
  scene.scene_number = Number(scene.scene_number) || scene.scene_number;
  if (!scene.decision_point || typeof scene.decision_point !== 'object') {
    scene.decision_point = { has_decision: false, question: "", choices: [] };
  }
  if (!Array.isArray(scene.decision_point.choices)) scene.decision_point.choices = [];
  if (scene.decision_point.question == null) scene.decision_point.question = "";

  const missing = required.filter(f => !(f in scene));
  if (missing.length > 0) {
    throw new Error(`Validation FAILED for scene "${scene.scene_id || "unknown"}": missing ${missing.join(", ")}`);
  }

  if (!Array.isArray(scene.characters) || scene.characters.length < 1) {
    throw new Error(`Validation FAILED for scene "${scene.scene_id}": characters must be a non-empty array.`);
  }

  // Normalize character IDs to lowercase before checking AND before returning
  scene.characters = scene.characters.map(c => String(c).toLowerCase());

  const invalidChars = scene.characters.filter(c => !validCharacterIds.includes(c));
  if (invalidChars.length > 0) {
    throw new Error(`Validation FAILED for scene "${scene.scene_id}": invalid character_id(s) ${invalidChars.join(", ")}. Valid IDs are: ${validCharacterIds.join(", ")}`);
  }

  if (scene.decision_point.has_decision) {
    if (scene.decision_point.choices.length < 1) {
      throw new Error(`Validation FAILED in scene "${scene.scene_id}": has_decision is true but choices is empty.`);
    }
    for (const choice of scene.decision_point.choices) {
      const choiceRequired = ["choice_id", "text", "is_correct", "consequence", "explanation", "reflection"];
      const missingChoice = choiceRequired.filter(f => !(f in choice) || choice[f] === "");
      if (missingChoice.length > 0) {
        throw new Error(`Validation FAILED in scene "${scene.scene_id}", choice "${choice.choice_id}": missing ${missingChoice.join(", ")}`);
      }
    }
  }
}

// ── Replace special non-breaking hyphens with normal ones ──
const clean = s => typeof s === 'string' ? s.replace(/\u2011/g, '-') : s;

for (const s of output.scenes) {
  for (const k of ['title', 'story_action', 'visual_description', 'dialogue_or_narration']) {
    s[k] = clean(s[k]);
  }
}

// ============================================================
// NEW: FACT CHECK AND FIX
// ============================================================
const factFix = { checked: false, fixes: [], skipped: [], warnings: [], error: '' };

if (FACT_CHECK) {
  const safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };
  const planner = safe(() => $('Validation').first().json.data, {}) || {};
  const agentOut = safe(() => $('Story Planner').first().json.output, {}) || {};
  const keyFacts = planner.key_facts || agentOut.key_facts || [];
  const finalAnswer = planner.final_answer || agentOut.final_answer || '';
  const objects = planner.recurring_objects || agentOut.recurring_objects || [];

  const sceneText = output.scenes.map((s) => {
    let t = `${s.scene_id} (scene ${s.scene_number}, ${s.title}): story_action: ${s.story_action} | visual_description: ${s.visual_description} | dialogue_or_narration: ${s.dialogue_or_narration} | continuity.from_previous: ${s.continuity?.from_previous || ''} | continuity.sets_up_next: ${s.continuity?.sets_up_next || ''}`;
    if (s.decision_point?.has_decision) {
      t += ` | decision: ${s.decision_point.question} ` + s.decision_point.choices.map((c) => `[${c.choice_id}: ${c.text}; correct=${c.is_correct}; ${c.consequence}]`).join(' ');
    }
    return t;
  }).join('\n');

  const prompt =
`You are a strict fact-checker for a children's educational story (age ${planner.target_age || 'young children'}).
Topic: ${planner.topic || 'unknown'}
Learning objectives: ${JSON.stringify(planner.learning_objectives || [])}
KEY FACTS (true and authoritative): ${JSON.stringify(keyFacts)}
Final answer: ${finalAnswer || 'not given'}
Recurring objects with a fixed look: ${JSON.stringify(objects)}

SCENES:
${sceneText}

Task: find statements in the scenes that are scientifically or practically WRONG, reversed, or that contradict the KEY FACTS, real science, everyday common knowledge, or each other (for example an item put into the wrong bin, a wrong step order, a wrong colour for a recurring object). Ignore style and wording that is merely plain.
For each wrong statement give a corrected replacement for that ONE field.
Rules for new_text: the same meaning and about the same length as the original, but correct; story_action and visual_description = exactly 1 short sentence; dialogue_or_narration = at most 2 short sentences; continuity fields = at most 12 words; no double quotes, no apostrophes, no contractions; keep the character names; do not add new events.
Allowed field values: story_action, visual_description, dialogue_or_narration, continuity.from_previous, continuity.sets_up_next.
If something wrong is only inside a decision point, do not fix it: put a short note in warnings.
Return ONLY this JSON: {"fixes":[{"scene_id":"scene_1","field":"story_action","new_text":"...","reason":"short reason"}],"warnings":["..."]}
Use an empty fixes list when everything is correct.`;

  let answer = null;
  for (let attempt = 0; attempt < 2 && !answer; attempt++) {
    try {
      const r = await sendRequest({
        method: 'POST', url: GROQ_URL, json: true, timeout: FIX_TIMEOUT_MS, returnFullResponse: true, ignoreHttpStatusErrors: true,
        headers: {  'Content-Type': 'application/json' },
        body: {
          model: FIX_MODEL, temperature: 0, max_completion_tokens: 2500, reasoning_effort: 'low',
          messages: [
            { role: 'system', content: 'You are a strict fact-checker. Reply with ONE JSON object only, no other text.' },
            { role: 'user', content: prompt },
          ],
        },
      });
      if (r.statusCode >= 200 && r.statusCode < 300) {
        const c = String(r.body?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '');
        const s0 = c.indexOf('{'), e0 = c.lastIndexOf('}') + 1;
        answer = JSON.parse(c.slice(s0, e0));
      } else if (r.statusCode === 401 || r.statusCode === 403) {
        throw new Error('VALIDATION2 FACT CHECK: Groq rejected the API key (HTTP ' + r.statusCode + '). Check the selected Groq credential.');
      } else if (r.statusCode === 404) {
        throw new Error('VALIDATION2 FACT CHECK: Groq says the model "' + FIX_MODEL + '" was not found (HTTP 404). Change FIX_MODEL at the top of this node.');
      } else {
        factFix.error = `Groq ${r.statusCode}: ` + String(r.body?.error?.message || '').slice(0, 120);
        if (attempt === 0) await new Promise((res) => setTimeout(res, 6000));   // one short pause, then one more try
      }
    } catch (e) {
      if (String(e.message || '').startsWith('VALIDATION2 FACT CHECK')) throw e;   // bad key / model: stop loudly
      factFix.error = String(e.message || e).slice(0, 150);
    }
  }

  if (answer) {
    factFix.checked = true;
    factFix.error = '';
    factFix.warnings = Array.isArray(answer.warnings) ? answer.warnings.slice(0, 6).map(String) : [];

    const ALLOWED = new Set(['story_action', 'visual_description', 'dialogue_or_narration', 'continuity.from_previous', 'continuity.sets_up_next']);
    const stripQuotes = (t) => String(t || '').replace(/["\u201C\u201D]/g, '').replace(/['\u2019]/g, '').replace(/\s+/g, ' ').trim();
    const sentences = (t, n) => ((t.match(/[^.!?]+[.!?]*/g) || [t]).slice(0, n).join(' ')).trim();
    const words = (t) => t.split(/\s+/).filter(Boolean).length;

    for (const f of (Array.isArray(answer.fixes) ? answer.fixes : [])) {
      if (factFix.fixes.length >= MAX_FIXES) { factFix.skipped.push('too many fixes'); break; }
      const scene = output.scenes.find((s) => s.scene_id === f?.scene_id);
      const field = String(f?.field || '');
      if (!scene || !ALLOWED.has(field)) { factFix.skipped.push(`${f?.scene_id}.${field}: not allowed`); continue; }
      let t = stripQuotes(f.new_text);
      if (!t) { factFix.skipped.push(`${scene.scene_id}.${field}: empty`); continue; }
      if (field === 'story_action' || field === 'visual_description') t = sentences(t, 1);
      else if (field === 'dialogue_or_narration') t = sentences(t, 2);
      else if (words(t) > 14) { factFix.skipped.push(`${scene.scene_id}.${field}: too long`); continue; }
      if (words(t) > 45) { factFix.skipped.push(`${scene.scene_id}.${field}: too long`); continue; }
      const [a, b] = field.split('.');
      const before = b ? scene[a]?.[b] : scene[a];
      if (t === before) continue;
      if (b) { scene[a] = scene[a] || {}; scene[a][b] = t; } else { scene[a] = t; }
      factFix.fixes.push({ scene_id: scene.scene_id, field, before, after: t, reason: String(f.reason || '').slice(0, 160) });
    }
  }
}

return [{ json: { status: "PASS", data: output, fact_fix: factFix } }];
};

```

### 21. Basic LLM Chain

- **Type and execution settings** `@n8n/n8n-nodes-langchain.chainLlm` · `{"typeVersion": 1.9, "retryOnFail": false, "waitBetweenTries": 5000}`
- **Configured input** Groq Chat Model2 [ai_languageModel 0 -> 0], Prepare Phase 3 Input [main 0 -> 0]
- **Configured output** Validation2 [main 0 -> 0]
- **Expected input** Prompt expressions and connected language model
- **Expected output** Generated text or parsed output when a parser is connected.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Prepare Phase 3 Input
- **Actual output** JSON keys isArtificialRecoveredEventItem, text · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "promptType": "define",
  "text": "=You are the Scene & Story Structure Generator. Using ONLY the data below, produce the full scene structure as ONE valid JSON object and nothing else.\n\nWrite compact JSON. Start the JSON immediately. Keep each action and narration focused on one observable event. Do not explain your planning or repeat examples.\n\nSCENES\n- The ORIGINAL SCENE OUTLINE is authoritative for scene count, scene_id, scene_number, order and main events. Never add, remove, merge, reorder or skip scenes.\n- The story must read as ONE continuous story. Each scene follows from the previous one and leads into the next. Never restart, jump back, repeat a scene or introduce an unrelated activity.\n- Only the LAST scene may conclude the story. Never say or imply the story, adventure, lesson or activity is finished before it.\n\nCHARACTERS\n- \"characters\" may contain ONLY exact lowercase character_id values from the CHARACTER BIBLE. Never invent or modify one. Every scene needs at least one.\n- Weather, nature, animals and objects (water, rain, wind, tree, bird, etc.) are NOT characters unless they exist in the Bible. Describe them only in story_action, visual_description or dialogue_or_narration.\n\nSTORY RULES (every story)\n- Scene N is the story beat of outline item N. Keep the beat order: setup, incident or discovery, impact, skill or try-it, result and answer.\n- Scene 1 is a happy, calm moment that shows the place and the characters. There is no problem yet.\n- Every scene is ONE moment with ONE main feeling. All three comic panels of a scene reuse the ONE picture, so describe only that moment.\n- dialogue_or_narration must say the specific action or the gist of the specific words of the beat, in plain reported speech without quotation marks (for example: Sam jokes that the drawing looks like a spider, and the other children laugh). Never keep it vague.\n- Impact scenes show the feeling in words a child can see: the face, the eyes, the posture.\n\nCONTINUITY\n- continuity.from_previous = the immediate previous scene (Scene 1: the story beginning). continuity.sets_up_next = the immediate next scene (final scene: how the story concludes, described concretely, e.g. They celebrate what they learned together). Max 12 words each. Never reference distant scenes.\n\nLEARNING\n- Learning objectives and educational concepts are authoritative. Each scene may introduce, practice, apply, observe or review a concept. Do not invent unrelated objectives or concepts.\n- The final scene must review or reinforce the MAIN learning objective, state the FINAL ANSWER in plain words, and answer the ADVENTURE QUESTION.\n\nFACTS AND OBJECTS\n- KEY FACTS are true and authoritative. Never reverse or mix them up. State a taught fact correctly in simple words. If unsure, use a simpler statement.\n- RECURRING OBJECTS have a fixed look. Use the exact name, colour and symbol in every scene.\n\nDECISION POINTS\n- Exactly where an outline item contains DECISION: that scene gets \"has_decision\": true and the question from the outline. Every other scene: has_decision false. If none: \"decision_point\": {\"has_decision\": false, \"question\": \"\", \"choices\": []} (never omit it).\n- If present: exactly 3 choices, usually exactly 1 correct. Each choice has choice_id, text, is_correct, consequence, explanation, reflection. A wrong choice never causes a fail state or game over: consequence, then explanation, then reflection, then the story continues. The correct choice also gets a short consequence and reflection.\n\nLENGTH LIMITS (age-appropriate language)\n- title: max 6 words. location: max 6 words.\n- story_action: 1 short sentence about THIS scene only (max 22 words).\n- visual_description: 1 sentence, max 26 words. START with the face and body language of every visible character (for example: Maya looks sad with a small frown and eyes down, Sam looks surprised), THEN the place and what they do. Name the feeling with plain visible words. Never write only the place.\n- learning_objective: 1 short sentence. educational_concept: short phrase.\n- dialogue_or_narration: max 3 short sentences, no future events.\n- decision question: 1 short sentence. Choice text: max 8 words. Consequence, explanation and reflection: 1 short sentence each.\n- Never use double quotes or apostrophes inside text values.\n\nDo not create images, videos, quizzes or activities beyond the decision points.\n\nOUTPUT (JSON only):\n{\"scenes\":[{\"scene_id\":\"scene_1\",\"scene_number\":1,\"title\":\"\",\"location\":\"\",\"characters\":[\"exact_character_id\"],\"story_action\":\"\",\"learning_objective\":\"\",\"educational_concept\":\"\",\"visual_description\":\"\",\"dialogue_or_narration\":\"\",\"decision_point\":{\"has_decision\":false,\"question\":\"\",\"choices\":[]},\"continuity\":{\"from_previous\":\"\",\"sets_up_next\":\"\"}}]}\n\nINPUT\nTitle: {{ $json.title }}\nTarget age: {{ $json.target_age }}\nTopic: {{ $json.topic }}\nWorld: {{ $json.world }}\nStory structure: {{ $json.story_structure }}\nLearning objectives: {{ JSON.stringify($json.learning_objectives) }}\nEducational concepts: {{ JSON.stringify($json.educational_concepts) }}\nOriginal scene outline: {{ JSON.stringify($json.scene_outline) }}\nLOCKED CHARACTER BIBLE: {{ JSON.stringify($json.character_bible) }}\nKey facts: {{ JSON.stringify($json.key_facts) }}\nFinal answer: {{ $json.final_answer }}\nRecurring objects: {{ JSON.stringify($json.recurring_objects) }}\nAdventure question: {{ $json.adventure_question }}\nWhen a recurring prop is visible, describe its canonical name and fixed look in visual_description. Use exactly one drawable instant in both fields. Place the essential action and named prop early. When an outline chains opening a package and later throwing it away, depict only the teaching moment and its visible context. Avoid a second pose or competing simultaneous action. Keep the same character clothing, hair, species and proportions across scenes unless the story explicitly changes them.\nLocation designs: {{ JSON.stringify($('Validation').first().json.data.location_designs || []) }}. Use the exact place name as location. Keep the designated backdrop and furniture for every return to that location. Describe the central physical action, including which hand or surface holds the object only if essential.",
  "messages": {
    "messageValues": []
  },
  "batching": {}
}
```

### 22. Prepare Phase 3 Input

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Validation1 [main 0 -> 0]
- **Configured output** Basic LLM Chain [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Validation1
- **Actual output** JSON keys adventure_question, character_bible, educational_concepts, final_answer, isArtificialRecoveredEventItem, key_facts, learning_objectives, recurring_objects, scene_outline, story_structure, target_age, title, topic, world · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const phase1 = $('Validation').first().json;\nconst phase2 = $('Validation1').first().json;\n\nif (!phase1?.data) {\n  throw new Error(\"Phase 1 data is missing.\");\n}\n\nif (!phase2?.data?.character_bible) {\n  throw new Error(\"Phase 2 character_bible is missing.\");\n}\n\n// the new story-planner fields (key facts, adventure question, final answer, recurring objects).\n// They are read from the validated planner data; if \"Validation\" does not keep them, they are read from the Story Planner output itself.\nconst safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };\nconst agentOut = safe(() => $('Story Planner').first().json.output, {}) || {};\nconst pick = (key, fallback) => phase1.data[key] ?? agentOut[key] ?? fallback;\n\nreturn [\n  {\n    json: {\n      title: phase1.data.title,\n      target_age: phase1.data.target_age,\n      topic: phase1.data.topic,\n      learning_objectives: phase1.data.learning_objectives,\n      educational_concepts: phase1.data.educational_concepts,\n      world: phase1.data.world,\n      story_structure: phase1.data.story_structure,\n      scene_outline: phase1.data.scene_outline,\n      key_facts: pick('key_facts', []),\n      adventure_question: pick('adventure_question', ''),\n      final_answer: pick('final_answer', ''),\n      recurring_objects: pick('recurring_objects', []),\n      character_bible: phase2.data.character_bible\n    }\n  }\n];"
}
```

### 23. Validation1

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Basic LLM Chain1 [main 0 -> 0]
- **Configured output** SS Progress: plan ready [main 0 -> 0], Extract Characters for Reference Images [main 0 -> 0], Prepare Phase 3 Input [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Basic LLM Chain1
- **Actual output** JSON keys data, isArtificialRecoveredEventItem, status · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const output = $input.first().json.output;\n\nif (!output || !Array.isArray(output.character_bible)) {\n  throw new Error(\n    \"Validation FAILED: character_bible is missing or is not an array.\"\n  );\n}\n\nconst required = [\n  \"character_id\",\n  \"name\",\n  \"role\",\n  \"description\",\n  \"visual_traits\",\n  \"personality\",\n  \"speaking_style\",\n  \"visual_identity_summary\",\n  \"consistency_rules\"\n];\n\nconst traitsRequired = [\n  \"body_shape\",\n  \"primary_color\",\n  \"secondary_color\",\n  \"face_features\",\n  \"clothing\",\n  \"accessories\"\n];\n\nfor (const char of output.character_bible) {\n\n  const missing = required.filter(\n    field =>\n      !(field in char) ||\n      char[field] === null ||\n      char[field] === \"\"\n  );\n\n  if (missing.length > 0) {\n    throw new Error(\n      `Validation FAILED for character \"${char.name || \"unknown\"}\": missing ${missing.join(\", \")}`\n    );\n  }\n\n  if (\n    typeof char.visual_traits !== \"object\" ||\n    char.visual_traits === null ||\n    Array.isArray(char.visual_traits)\n  ) {\n    throw new Error(\n      `Validation FAILED for character \"${char.name}\": visual_traits must be an object.`\n    );\n  }\n\n  const missingTraits = traitsRequired.filter(\n    field =>\n      !(field in char.visual_traits) ||\n      char.visual_traits[field] === null ||\n      char.visual_traits[field] === \"\"\n  );\n\n  if (missingTraits.length > 0) {\n    throw new Error(\n      `Validation FAILED for character \"${char.name}\": missing visual_traits fields: ${missingTraits.join(\", \")}`\n    );\n  }\n\n  if (!Array.isArray(char.consistency_rules) || char.consistency_rules.length === 0) {\n    throw new Error(\n      `Validation FAILED for character \"${char.name}\": consistency_rules must be a non-empty array.`\n    );\n  }\n}\n\nconst ids = output.character_bible.map(char => char.character_id);\nif (new Set(ids).size !== ids.length) {\n  throw new Error(\"Validation FAILED: duplicate character_id found.\");\n}\n\nconst names = output.character_bible.map(char => char.name.trim().toLowerCase());\nif (new Set(names).size !== names.length) {\n  throw new Error(\"Validation FAILED: duplicate character name found.\");\n}\n\nreturn [\n  {\n    json: {\n      status: \"PASS\",\n      data: output\n    }\n  }\n];"
}
```

### 24. Groq Chat Model1

- **Type and execution settings** `@n8n/n8n-nodes-langchain.lmChatGroq` · `{"typeVersion": 1}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** Basic LLM Chain1 [ai_languageModel 0 -> 0]
- **Expected input** Upstream messages and linked AI engine context
- **Expected output** Provider completion and usage passed to the agent or chain.
- **Credential reference types** groqApi
- **Expression references** No literal cross-node selector found.
- **Actual input source** Basic LLM Chain1
- **Actual output** JSON keys estimatedTokens, isArtificialRecoveredEventItem, messages, options, response, tokenUsage · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "model": "openai/gpt-oss-120b",
  "options": {}
}
```

### 25. Validation

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Story Planner [main 0 -> 0]
- **Configured output** Basic LLM Chain1 [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Story Planner
- **Actual output** JSON keys data, isArtificialRecoveredEventItem, status · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Empty or non-object planner output caused a generic membership test error.
- **Cause and modification** Required-field checks previously assumed a parsed JSON object. Reject absent, non-object and array planner payloads before field lookup.
- **Validation and status** Empty planner payload fixture. Partially passed. New end-to-end run pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const output = $input.first().json.output;\n\nconst required = [\"title\", \"target_age\", \"topic\", \"learning_objectives\", \"educational_concepts\", \"characters_needed\", \"world\", \"story_structure\", \"scene_outline\"];\n\nconst missing = required.filter(field => !(field in output));\n\nif (missing.length > 0) {\n  throw new Error(`Validation FAILED. Missing fields: ${missing.join(\", \")}`);\n}\n\n// Use the title typed in StorySpark. Manual runs have none and keep the planner's title.\nconst wanted = (() => { try { return String($('Input').first().json.title || '').replace(/\\s+/g, ' ').trim(); } catch (e) { return ''; } })();\nif (wanted && wanted.length <= 60) output.title = wanted;\n\nreturn [{ json: { status: \"PASS\", data: output } }];"
}
```

### 26. Structured Output Parser

- **Type and execution settings** `@n8n/n8n-nodes-langchain.outputParserStructured` · `{"typeVersion": 1.3}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** Story Planner [ai_outputParser 0 -> 0]
- **Expected input** Agent-generated structured output
- **Expected output** JSON conforming to the declared schema or parser error.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Story Planner
- **Actual output** JSON keys action, isArtificialRecoveredEventItem, response, text · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1321, 1323, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "schemaType": "manual",
  "inputSchema": "{\n  \"type\": \"object\",\n  \"properties\": {\n    \"title\": {\n      \"type\": \"string\"\n    },\n    \"target_age\": {\n      \"type\": \"string\"\n    },\n    \"topic\": {\n      \"type\": \"string\"\n    },\n    \"learning_objectives\": {\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"string\"\n      },\n      \"minItems\": 1,\n      \"maxItems\": 3\n    },\n    \"educational_concepts\": {\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"string\"\n      },\n      \"minItems\": 1,\n      \"maxItems\": 6\n    },\n    \"key_facts\": {\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"string\"\n      },\n      \"minItems\": 2,\n      \"maxItems\": 6\n    },\n    \"adventure_question\": {\n      \"type\": \"string\"\n    },\n    \"final_answer\": {\n      \"type\": \"string\"\n    },\n    \"recurring_objects\": {\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"object\",\n        \"properties\": {\n          \"name\": {\n            \"type\": \"string\"\n          },\n          \"look\": {\n            \"type\": \"string\"\n          }\n        },\n        \"required\": [\n          \"name\",\n          \"look\"\n        ],\n        \"additionalProperties\": false\n      },\n      \"maxItems\": 5\n    },\n    \"characters_needed\": {\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"object\",\n        \"properties\": {\n          \"name\": {\n            \"type\": \"string\"\n          },\n          \"role\": {\n            \"type\": \"string\"\n          },\n          \"description\": {\n            \"type\": \"string\"\n          }\n        },\n        \"required\": [\n          \"name\",\n          \"role\",\n          \"description\"\n        ],\n        \"additionalProperties\": false\n      },\n      \"minItems\": 1,\n      \"maxItems\": 3\n    },\n    \"world\": {\n      \"type\": \"string\"\n    },\n    \"story_structure\": {\n      \"type\": \"string\"\n    },\n    \"scene_outline\": {\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"string\"\n      },\n      \"minItems\": 3,\n      \"maxItems\": 6\n    },\n    \"post_story_challenge\": {\n      \"type\": \"array\",\n      \"minItems\": 3,\n      \"maxItems\": 4,\n      \"items\": {\n        \"type\": \"object\",\n        \"additionalProperties\": false,\n        \"properties\": {\n          \"setup\": {\n            \"type\": \"string\"\n          },\n          \"question\": {\n            \"type\": \"string\"\n          },\n          \"hint\": {\n            \"type\": \"string\"\n          },\n          \"choices\": {\n            \"type\": \"array\",\n            \"minItems\": 3,\n            \"maxItems\": 3,\n            \"items\": {\n              \"type\": \"object\",\n              \"additionalProperties\": false,\n              \"properties\": {\n                \"text\": {\n                  \"type\": \"string\"\n                },\n                \"is_correct\": {\n                  \"type\": \"boolean\"\n                },\n                \"consequence\": {\n                  \"type\": \"string\"\n                }\n              },\n              \"required\": [\n                \"text\",\n                \"is_correct\",\n                \"consequence\"\n              ]\n            }\n          }\n        },\n        \"required\": [\n          \"setup\",\n          \"question\",\n          \"hint\",\n          \"choices\"\n        ]\n      }\n    },\n    \"location_designs\": {\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"object\",\n        \"properties\": {\n          \"name\": {\n            \"type\": \"string\"\n          },\n          \"look\": {\n            \"type\": \"string\"\n          }\n        },\n        \"required\": [\n          \"name\",\n          \"look\"\n        ]\n      }\n    }\n  },\n  \"required\": [\n    \"title\",\n    \"target_age\",\n    \"topic\",\n    \"learning_objectives\",\n    \"educational_concepts\",\n    \"key_facts\",\n    \"adventure_question\",\n    \"final_answer\",\n    \"recurring_objects\",\n    \"characters_needed\",\n    \"world\",\n    \"story_structure\",\n    \"scene_outline\",\n    \"location_designs\"\n  ],\n  \"additionalProperties\": false\n}"
}
```

### 27. Groq Chat Model

- **Type and execution settings** `@n8n/n8n-nodes-langchain.lmChatGroq` · `{"typeVersion": 1}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** Story Planner [ai_languageModel 0 -> 0]
- **Expected input** Upstream messages and linked AI engine context
- **Expected output** Provider completion and usage passed to the agent or chain.
- **Credential reference types** groqApi
- **Expression references** No literal cross-node selector found.
- **Actual input source** Story Planner
- **Actual output** JSON keys estimatedTokens, isArtificialRecoveredEventItem, messages, options, response, tokenUsage · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1313, 1316, 1318, 1321, 1323, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "model": "openai/gpt-oss-120b",
  "options": {
    "maxTokensToSample": 5000
  }
}
```

### 28. Story Planner

- **Type and execution settings** `@n8n/n8n-nodes-langchain.agent` · `{"typeVersion": 3.1, "retryOnFail": false, "maxTries": 4, "waitBetweenTries": 15000, "onError": "continueErrorOutput"}`
- **Configured input** Structured Output Parser [ai_outputParser 0 -> 0], Groq Chat Model [ai_languageModel 0 -> 0], Input [main 0 -> 0], Wait before retrying Story Planner [main 0 -> 0]
- **Configured output** Validation [main 0 -> 0], Plan retry after provider cooldown [main 1 -> 0]
- **Expected input** Assigned story brief, model and structured parser
- **Expected output** Plan object or controlled error output.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Input
- **Actual output** JSON keys age_group, attempt, callback_base_url, callback_token, error, isArtificialRecoveredEventItem, job_id, learning_objective, notes, output, title, topic · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1313, 1316, 1318, 1321, 1323, 1327, 1329
- **Finding** 1321 exceeded the Groq token-per-minute limit. Existing dedicated waits replace the n8n built-in five-second retry cap. Execution 1323 also returned a length-truncated response. Verify planned fields and the same objective throughout the graph.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "promptType": "define",
  "text": "=Start the JSON immediately. Use compact phrases and avoid repeating story facts across fields.\n\nYou are a children's educational STORY planner. You plan a short story that a child can follow from the beginning to the end, and that teaches the learning objective through what the characters do.\n\nCreate ONLY a structured story plan. Do not write the finished story, the dialogue or the full scenes.\n\nTopic: {{ $('Input').item.json.topic }}\nTarget age: {{ $('Input').item.json.age_group }}\nLearning objective: {{ $('Input').item.json.learning_objective }}\n\nRequested story title: {{ $('Input').item.json.title }}\nAdditional story notes: {{ $('Input').item.json.notes }}\n\nSTORY SHAPE (the most important rule)\nPlan EXACTLY 5 scene_outline items, in the order below. Each item is ONE story moment (one place, one main feeling) written like this:\n\"<BEAT NAME>: <where and when>; <who does or says exactly what>; <what it shows or teaches>.\" Maximum 40 words per item.\nBe specific. Name the place, the object, the exact action, or the gist of the exact words that are said. Never write vague lines such as \"a character learns the rule\".\n\nPick the shape that fits the topic and write its name in story_structure.\n\nShape A, \"Problem and Skill\" (behaviour, feelings, friendship, teasing, bullying, sharing, honesty, safety habits):\n1. SETUP: show the everyday place, who the characters are, what they enjoy together, and a happy start. No problem yet.\n2. INCIDENT: the specific thing that goes wrong or crosses a line. Say the exact action, or the gist of the exact words.\n3. IMPACT: show clearly how it feels or what it causes, in the face and the body. End this item with: DECISION: <one short question a child can answer, for example What should Maya do?>\n4. SKILL: a character uses the skill from the learning objective, calmly, step by step.\n5. REPAIR AND ANSWER: what changes now. State the final answer to the adventure question in plain words.\n\nShape B, \"Curiosity and Discovery\" (science, nature and how things work):\n1. SETUP: a character is curious about something in daily life, in a real place.\n2. DISCOVERY: the first key fact or step, shown by an action.\n3. DISCOVERY: the next key fact or step. End this item with: DECISION: <one short question that asks the child to predict or choose>\n4. TRY IT: the character uses what was learned, correctly.\n5. RESULT AND ANSWER: what happens. State the final answer to the adventure question in plain words.\n\nUse Shape A when you are unsure and the topic is about people. Use Shape B otherwise.\n\nOther requirements\n* Return only JSON matching the configured output schema. No markdown, no explanation, no text outside the JSON.\n* title: at most 6 words, warm and friendly, names the idea. It must not sound like a lecture.\n* world: the one specific place of the story (for example \"a sunny school playground\"), not a general phrase.\n* adventure_question: one curious question the story answers. final_answer: one or two short sentences that answer it.\n* recurring_objects: the 1 to 3 objects that matter most in the story, always including the main object, food or item. For each give name and look: one short phrase with colour, shape and quantity, written so a painter draws it the same way every time (example: name \"grapes\", look \"a hanging bunch of many small round purple grapes with green leaves\"). Never describe an object as a single ball or egg.\n* key_facts: exactly 3 short, true rules the child can remember. Each is one sentence of at most 12 words.\n* recurring_objects: 1-3 simple objects the characters use. Each must be easy to draw clearly in a cartoon: a big, simple shape, a strong colour, and an obvious way of being held or worn (for example a big red ball, a green badge on the shirt, a yellow ribbon tied to a bag). Do not choose thin, tiny or unclear items such as bracelets, necklaces, strings, coins or jewellery.\n* Create only 1-3 named, sentient characters who actively take part in the story. Do not create characters for natural phenomena, forces, weather or objects (sun, clouds, rain, wind, water, fire). Treat them as part of the place.\n* Characters must directly support the learning objective. Do not introduce unrelated educational concepts.\n* Keep the tone gentle and age-appropriate. Never show a child as a villain. A child who makes a mistake can learn from it. No violence, no scary content.\n* Stay strictly within the given topic and learning objective.\n\nAccuracy and teaching rules (they apply to every topic)\n* Every fact the story teaches must be correct and commonly accepted. Check each fact before you write the item. If you are not completely sure, choose a simpler example you are certain about.\n* Never describe a wrong, reversed or mixed-up action as part of the story, even by mistake.\n* Together the 5 items must fully achieve the learning objective. The last item must state the final answer or rule.\n\nProvide exactly two outline items with DECISION questions, including the required scene 3 decision and one distinct scene 4 question about the story. Use the second to check understanding of a different moment or consequence.\n\nPOST-STORY CHALLENGE: In post_story_challenge, write an array of three or four short, distinct situations from a child’s daily life. Use different settings and dilemmas with the same learning objective. For each, write one self-contained situation\nin a clearly different setting from the story. It should test the same learning objective\nthrough a decision, without revealing the answer. Match the target reading age. Include\nexactly three plausible actions, exactly one correct, and a short, realistic consequence\nof each action. Consequences must explain the effect without shaming the player or claiming\nthat other people will certainly react a particular way. Add one helpful clue that does not\ngive away the answer. For factual lessons, choose an application of the fact. Changing characters or settings alone does not make a distinct question. Avoid vague mechanisms such as a drain line; name the observable feature, such as a drainage hole. Use a different decision skill in each example (such as choosing a container, placing it safely, or keeping it clean), whenever it fits the lesson. Make each scenario physically plausible. If the story has a damaged prop, explicitly show repair or replacement before it becomes usable. Do not invent misleading causes to teach a lesson. Avoid repeating\nthe video's decision question. Put these challenges only in post_story_challenge.\n\nHonor explicit appearance details in the user's title, topic and notes. Record the main prop first in recurring_objects. For look, start with its distinguishing colour or material, then shape or markings in at most eight words. Keep the same design across scenes. Describe only story-required state changes.\nPlan location_designs: for each distinct place give a short name and a visual anchor under 12 words: backdrop plus shape/material of any recurring furniture. Assign a different design only when the story actually moves.\nVISUAL DIRECTION: Plan illustrations suitable for a children's picture book. Use fully clothed characters in everyday, age-appropriate settings. Teach difficult choices through calm dialogue, asking for help or making things right. Keep the story's learning objective and the concrete action or object that explains it.",
  "hasOutputParser": true,
  "options": {}
}
```

### 29. Input

- **Type and execution settings** `n8n-nodes-base.set` · `{"typeVersion": 3.4}`
- **Configured input** StorySpark Webhook [main 0 -> 0], When clicking ‘Execute workflow’ [main 0 -> 0]
- **Configured output** SS Progress: planning started [main 0 -> 0], Story Planner [main 0 -> 0]
- **Expected input** Webhook or manual test item
- **Expected output** Configured assignments as story parameters and callback context.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** StorySpark Webhook
- **Actual output** JSON keys age_group, attempt, callback_base_url, callback_token, isArtificialRecoveredEventItem, job_id, learning_objective, notes, title, topic · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1313, 1316, 1318, 1321, 1323, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "assignments": {
    "assignments": [
      {
        "id": "4462d91f-a9c6-4aea-bd7b-313653e34f29",
        "name": "topic",
        "value": "={{ $json.body ? $json.body.topic : \"No Bullying Just Friends\" }}",
        "type": "string"
      },
      {
        "id": "7def4e0a-3229-4c35-9259-55038dcf0a82",
        "name": "age_group",
        "value": "={{ $json.body ? $json.body.age_group : \"7-11\" }}",
        "type": "string"
      },
      {
        "id": "28f298cc-b0be-4028-82f8-6c11008d76ac",
        "name": "learning_objective",
        "value": "={{ $json.body ? (($json.body.learning_objectives || []).join(\"; \") || $json.body.topic) : 'Reflecting on \"just friends\" dynamics—even difficult ones—helps you recognize the difference between harmless banter and disrespect, teaching you how to set firm boundaries and choose friends who truly value you.' }}",
        "type": "string"
      },
      {
        "id": "0105d7f1-05bf-4638-8685-09370a50f9af",
        "name": "title",
        "value": "={{ $json.body ? $json.body.title : \"\" }}",
        "type": "string"
      },
      {
        "id": "84088994-ea78-4eef-9b5d-e4c1601d0cd4",
        "name": "notes",
        "value": "={{ $json.body ? ($json.body.notes || \"\") : \"\" }}",
        "type": "string"
      },
      {
        "id": "f75537cb-1d15-4220-8a0d-a2f8dc9f47ce",
        "name": "job_id",
        "value": "={{ $json.body ? $json.body.job_id : \"\" }}",
        "type": "string"
      },
      {
        "id": "22e471e4-5a05-4311-add7-3f358239677e",
        "name": "attempt",
        "value": "={{ $json.body ? $json.body.attempt : 0 }}",
        "type": "number"
      },
      {
        "id": "ae5d8d3c-eaff-4852-87ed-0c78ccc11499",
        "name": "callback_base_url",
        "value": "={{ $json.body ? $json.body.callback.base_url : \"\" }}",
        "type": "string"
      },
      {
        "id": "39f19a05-0047-47bd-a3d0-dc7dc9beee90",
        "name": "callback_token",
        "value": "={{ $json.body ? $json.body.callback.token : \"\" }}",
        "type": "string"
      }
    ]
  },
  "options": {}
}
```

### 30. When clicking ‘Execute workflow’

- **Type and execution settings** `n8n-nodes-base.manualTrigger` · `{"typeVersion": 1}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** Input [main 0 -> 0]
- **Expected input** Manual n8n launch
- **Expected output** Empty initial item for manual defaults.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** No execution payload retained.
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{}
```

### 31. Prepare Phase 5 Input

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Validation2 [main 0 -> 0]
- **Configured output** Build Batches [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Basic LLM Chain1, Story Planner
- **Actual input source** Validation2
- **Actual output** JSON keys character_bible, isArtificialRecoveredEventItem, scenes, story_plan · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const input = $input.first().json;\nconst rawScenes = input.data?.scenes || [];\n\nif (!rawScenes.length) {\n  throw new Error('Prepare Phase 5 Input: no scenes found in Validation2 output.');\n}\n\nconst plan = $('Story Planner').first().json;\nconst bible = $('Basic LLM Chain1').first().json;\n\n// First scene has no previous scene, last scene has no next scene.\n// Give them a short real sentence so no continuity field is ever empty.\nconst lastIndex = rawScenes.length - 1;\n\nconst scenes = rawScenes.map((scene, i) => {\n  const c = scene.continuity && typeof scene.continuity === 'object'\n    ? { ...scene.continuity }\n    : { from_previous: '', sets_up_next: '' };\n\n  if (i === 0 && !String(c.from_previous || '').trim()) {\n    c.from_previous = 'The story begins here.';\n  }\n  if (i === lastIndex && !String(c.sets_up_next || '').trim()) {\n    c.sets_up_next = 'The story ends happily here.';\n  }\n\n  return { ...scene, continuity: c };\n});\n\nreturn [{\n  json: {\n    story_plan: plan.story_plan || plan,\n    character_bible: bible.character_bible || bible,\n\n    // Build Batches expects scenes[0].text to be a JSON string\n    scenes: [\n      { text: JSON.stringify({ scenes }) }\n    ]\n  }\n}];"
}
```

### 32. Build Batches

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Prepare Phase 5 Input [main 0 -> 0]
- **Configured output** Loop Over Items [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Prepare Phase 5 Input
- **Actual output** JSON keys all_scenes, attempt, batch_index, isArtificialRecoveredEventItem, only_scenes, phase5_context, repair_note, scenes, total_batches, total_scenes · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// PHASE 5 — BUILD BATCHES\n// ============================================================\n// Input from \"Prepare Phase 5 Input\":\n//\n// {\n//   story_plan: {...},\n//   character_bible: {...},\n//   scenes: [\n//     {\n//       text: \"{\\\"scenes\\\":[ ... ]}\"\n//     }\n//   ]\n// }\n//\n// Output:\n// Batch 1 → scene_1 + scene_2\n// Batch 2 → scene_3 + scene_4\n// Batch 3 → scene_5\n//\n// Every batch keeps ALL scenes in all_scenes.\n// ============================================================\n\nconst input = $input.first().json;\n\nconst BATCH_SIZE = 2;\n\n\n// ============================================================\n// 1. GET SCENE TEXT\n// ============================================================\n\nconst sceneItems = input.scenes;\n\nif (\n  !Array.isArray(sceneItems) ||\n  sceneItems.length === 0\n) {\n  throw new Error(\n    'Build Batches: \"scenes\" array is missing or empty.'\n  );\n}\n\nlet rawText = sceneItems[0].text;\n\nif (!rawText) {\n  throw new Error(\n    'Build Batches: scenes[0].text is missing.'\n  );\n}\n\n\n// ============================================================\n// 2. PARSE SCENE JSON\n// ============================================================\n\nlet phase3;\n\ntry {\n\n  phase3 = JSON.parse(rawText);\n\n} catch (error) {\n\n  const cleaned = String(rawText)\n    .replace(/^```json\\s*/i, '')\n    .replace(/^```\\s*/i, '')\n    .replace(/\\s*```$/i, '')\n    .trim();\n\n  try {\n\n    phase3 = JSON.parse(cleaned);\n\n  } catch (error2) {\n\n    throw new Error(\n      'Build Batches: Could not parse scenes[0].text as JSON.'\n    );\n  }\n}\n\n\n// ============================================================\n// 3. GET COMPLETE SCENE ARRAY\n// ============================================================\n\nif (\n  !phase3 ||\n  !Array.isArray(phase3.scenes)\n) {\n  throw new Error(\n    'Build Batches: Parsed scene data does not contain a scenes array.'\n  );\n}\n\nconst scenes = phase3.scenes;\n\n\n// ============================================================\n// 4. SORT + PRESERVE COMPLETE SCENES\n// ============================================================\n\nconst allScenes = scenes\n  .map((scene, index) => ({\n    ...scene,\n\n    scene_number:\n      Number(scene.scene_number) || index + 1\n  }))\n  .sort(\n    (a, b) =>\n      a.scene_number - b.scene_number\n  );\n\n\n// ============================================================\n// 5. VALIDATE COMPLETE DATA\n// ============================================================\n\nif (allScenes.length === 0) {\n  throw new Error(\n    'Build Batches: No scenes found.'\n  );\n}\n\nfor (const scene of allScenes) {\n\n  if (!scene.scene_id) {\n    throw new Error(\n      'Build Batches: A scene is missing scene_id.'\n    );\n  }\n\n  if (!scene.story_action) {\n    throw new Error(\n      `Build Batches: ${scene.scene_id} is missing story_action.`\n    );\n  }\n\n  if (!scene.learning_objective) {\n    throw new Error(\n      `Build Batches: ${scene.scene_id} is missing learning_objective.`\n    );\n  }\n\n  if (!scene.educational_concept) {\n    throw new Error(\n      `Build Batches: ${scene.scene_id} is missing educational_concept.`\n    );\n  }\n}\n\n\n// ============================================================\n// 6. CALCULATE BATCHES\n// ============================================================\n\nconst totalScenes = allScenes.length;\n\nconst totalBatches = Math.ceil(\n  totalScenes / BATCH_SIZE\n);\n\n\n// ============================================================\n// 7. BUILD OUTPUT\n// ============================================================\n\nconst output = [];\n\nfor (\n  let i = 0;\n  i < totalScenes;\n  i += BATCH_SIZE\n) {\n\n  const batchScenes = allScenes.slice(\n    i,\n    i + BATCH_SIZE\n  );\n\n  const onlyScenes = batchScenes.map(\n    scene => scene.scene_id\n  );\n\n  output.push({\n\n    json: {\n\n      // Batch information\n      batch_index: output.length + 1,\n\n      total_batches: totalBatches,\n\n      total_scenes: totalScenes,\n\n\n      // ======================================================\n      // COMPLETE STORY\n      // ======================================================\n\n      all_scenes: allScenes,\n\n\n      // ======================================================\n      // CURRENT BATCH\n      // ======================================================\n\n      scenes: batchScenes,\n\n\n      // ======================================================\n      // SCENES TO GENERATE\n      // ======================================================\n\n      only_scenes: onlyScenes,\n\n\n      // ======================================================\n      // PHASE 5 CONTROL\n      // ======================================================\n\n      attempt: 1,\n\n      repair_note: '',\n\n\n      phase5_context: {\n\n        total_scenes: totalScenes,\n\n        requested_scene_ids: onlyScenes,\n\n        requested_count: onlyScenes.length,\n\n        final_scene_id:\n          allScenes[\n            allScenes.length - 1\n          ].scene_id\n\n      }\n\n    }\n\n  });\n}\n\n\n// ============================================================\n// 8. FINAL VALIDATION\n// ============================================================\n\nif (output.length !== totalBatches) {\n\n  throw new Error(\n    `Build Batches: Expected ${totalBatches} batches, got ${output.length}.`\n  );\n}\n\n\n// ============================================================\n// 9. RETURN\n// ============================================================\n\nreturn output;"
}
```

### 33. Loop Over Items

- **Type and execution settings** `n8n-nodes-base.splitInBatches` · `{"typeVersion": 3}`
- **Configured input** Build Batches [main 0 -> 0], Wait [main 0 -> 0]
- **Configured output** Final Report [main 0 -> 0], Build Request [main 1 -> 0]
- **Expected input** Input item array
- **Expected output** Loop stream and completion stream.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Batches, Wait
- **Actual output** JSON keys all_scenes, attempt, batch_index, failed_ids, good_scenes, isArtificialRecoveredEventItem, only_scenes, outcome, phase5_context, repair_note, scenes, total_batches, total_scenes, validation · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "options": {}
}
```

### 34. Build Request

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Loop Over Items [main 1 -> 0], Wait1 [main 0 -> 0]
- **Configured output** HTTP Request [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Loop Over Items
- **Actual output** JSON keys all_scenes, attempt, batch_index, body, isArtificialRecoveredEventItem, only_scenes, phase5_context, repair_note, scenes, total_batches, total_scenes · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// PHASE 5 — STORYTELLING / NARRATION REQUEST BUILDER\n// ============================================================\n// Input:\n// Build Batches\n//\n// Uses:\n// - all_scenes      = complete locked Phase 3 story\n// - scenes          = current batch\n// - only_scenes     = scenes to generate\n//\n// Output:\n// - body.messages ready for the Phase 5 LLM\n// ============================================================\n\nconst it = $input.first().json;\n\n\n// ============================================================\n// 1. VALIDATE INPUT\n// ============================================================\n\nif (\n  !Array.isArray(it.all_scenes) ||\n  it.all_scenes.length === 0\n) {\n  throw new Error(\n    'Phase 5: all_scenes is missing or empty.'\n  );\n}\n\nif (\n  !Array.isArray(it.scenes) ||\n  it.scenes.length === 0\n) {\n  throw new Error(\n    'Phase 5: current scenes batch is missing or empty.'\n  );\n}\n\n\n// ============================================================\n// 2. COMPLETE STORY\n// ============================================================\n\nconst allScenes = [...it.all_scenes]\n  .sort((a, b) => {\n    const na = Number(a.scene_number) || 0;\n    const nb = Number(b.scene_number) || 0;\n\n    return na - nb;\n  });\n\nconst totalScenes = allScenes.length;\n\n\n// ============================================================\n// 3. REQUESTED SCENES\n// ============================================================\n\nconst ids =\n  Array.isArray(it.only_scenes) &&\n  it.only_scenes.length\n    ? it.only_scenes\n    : it.scenes.map(\n        scene => scene.scene_id\n      );\n\n\n// ============================================================\n// 4. VALIDATE REQUESTED IDs\n// ============================================================\n\nconst sceneMap = new Map(\n  allScenes.map((scene, index) => [\n    scene.scene_id,\n    {\n      scene,\n      index\n    }\n  ])\n);\n\nfor (const id of ids) {\n\n  if (!sceneMap.has(id)) {\n\n    throw new Error(\n      `Phase 5: requested scene_id \"${id}\" does not exist in all_scenes.`\n    );\n  }\n}\n\n\n// ============================================================\n// 5. STORY INFO FROM THE EARLIER NODES (nothing is typed by hand)\n// ============================================================\n// Title, topic and age are read from the nodes that already hold them.\n// If a value cannot be found, the fallback is shown in the output\n// (phase5_context.story_info.age_source) so you can see it.\n// ============================================================\n\n// --- the only numbers you may want to change ---\nconst DEFAULT_AGE_RANGE = [7, 11];   // used ONLY if no age is found anywhere in the workflow\nconst MAX_SENTENCES     = 3;         // narrator: at most this many short sentences per scene\n// words per scene by child age (youngest age group first). Kids follow short narration best.\nconst NARRATOR_WORDS_BY_AGE = [\n  { upTo: 7,  range: [20, 35], dialogue: 10, visible: 8  },\n  { upTo: 9,  range: [25, 40], dialogue: 12, visible: 9  },\n  { upTo: 99, range: [30, 45], dialogue: 14, visible: 10 }\n];\n\nfunction safeNode(name) {\n  try {\n    const x = $(name).first();\n    return x && x.json ? x.json : null;\n  } catch (e) {\n    return null;\n  }\n}\n\n// places where the story info may live (first match wins)\nconst sources = [\n  ['this item',  it],\n  ['Validation', safeNode('Validation')?.data || safeNode('Validation')],\n  ['Input',      safeNode('Input')]\n].filter(s => s[1] && typeof s[1] === 'object');\n\n// look for a key (also inside nested objects, 3 levels deep)\nfunction findKey(obj, regex, depth = 0) {\n  if (!obj || typeof obj !== 'object' || depth > 3) return null;\n  for (const [k, v] of Object.entries(obj)) {\n    if (regex.test(k) && (typeof v === 'string' || typeof v === 'number') && String(v).trim()) {\n      return String(v).trim();\n    }\n  }\n  for (const v of Object.values(obj)) {\n    if (v && typeof v === 'object' && !Array.isArray(v)) {\n      const r = findKey(v, regex, depth + 1);\n      if (r) return r;\n    }\n  }\n  return null;\n}\n\nfunction pick(regex) {\n  for (const [label, obj] of sources) {\n    const v = findKey(obj, regex);\n    if (v) return { value: v, source: label };\n  }\n  return null;\n}\n\nconst titleFound = pick(/^(story_?title|title|story_?name)$/i);\nconst topicFound = pick(/^(topic|subject|learning_?topic|concept)$/i);\nconst ageFound   = pick(/^(target_?|child_?|audience_?|reader_?)?age(s|_?range|_?group)?$/i);\n\nconst storyTitle =\n  titleFound?.value ||\n  topicFound?.value ||\n  allScenes[0]?.educational_concept ||\n  allScenes[0]?.title ||\n  'this story';\n\nconst topic =\n  topicFound?.value ||\n  allScenes[0]?.educational_concept ||\n  storyTitle;\n\n// age: \"6-8\", \"ages 7 to 11\", \"7\", ...\nlet ageMin = DEFAULT_AGE_RANGE[0];\nlet ageMax = DEFAULT_AGE_RANGE[1];\nlet ageSource = 'default (no age found)';\n\nif (ageFound) {\n  const nums = (ageFound.value.match(/\\d+/g) || [])\n    .map(Number)\n    .filter(n => n >= 3 && n <= 18);\n  if (nums.length) {\n    ageMin = Math.min(...nums);\n    ageMax = Math.max(...nums);\n    ageSource = ageFound.source;\n  }\n}\n\nconst ageLabel = ageMin === ageMax ? String(ageMin) : `${ageMin}-${ageMax}`;\nconst age = Math.round((ageMin + ageMax) / 2);   // midpoint, used to choose the limits below\n\n\n// ============================================================\n// 6. AGE-SPECIFIC LIMITS (chosen from the age above)\n// ============================================================\n\nconst band =\n  NARRATOR_WORDS_BY_AGE.find(b => age <= b.upTo) ||\n  NARRATOR_WORDS_BY_AGE[NARRATOR_WORDS_BY_AGE.length - 1];\n\nconst narratorWordRange =\n  `${band.range[0]}-${band.range[1]}`;\n\nconst dialogueWordLimit =\n  band.dialogue;\n\nconst visibleTextWordLimit =\n  band.visible;\n\n\nconst ageRules = `\nTarget age range: ${ageLabel}\n\nNarrator story length:\n${narratorWordRange} words. Never more than ${band.range[1]} words.\n\nNarrator story:\n- 1-${MAX_SENTENCES} VERY short sentences. Each sentence at most 14 words.\n- It will be READ ALOUD slowly to a child, so use simple everyday words.\n- Say what is happening and why it matters. One idea per sentence.\n- Do NOT start every scene with the location. Mention the place only when it changes from the previous scene. Vary how sentences begin.\n- Tell the learning meaning in simple words, only when it fits.\n- Do NOT merely read visible_text.\n- Do NOT merely repeat dialogue.\n- No dashes, no brackets, no lists, no numbers written as digits. Write them as words.\n\nDialogue:\n- 0-2 lines.\n- Maximum ${dialogueWordLimit} words per line.\n\nVisible text:\n- Exactly one short item.\n- Maximum ${visibleTextWordLimit} words.\n`;\n\n\n// ============================================================\n// 7. BUILD DETERMINISTIC SCENE CONTEXT\n// ============================================================\n\nconst sceneContexts = ids.map(id => {\n\n  const entry = sceneMap.get(id);\n\n  const scene = entry.scene;\n  const index = entry.index;\n\n  const isFirst =\n    index === 0;\n\n  const isFinal =\n    index === totalScenes - 1;\n\n\n  const previous =\n    !isFirst\n      ? allScenes[index - 1]\n      : null;\n\n  const next =\n    !isFinal\n      ? allScenes[index + 1]\n      : null;\n\n\n  const phase3FromPrevious =\n    String(\n      scene.continuity?.from_previous || ''\n    ).trim();\n\n\n  const phase3SetsUpNext =\n    String(\n      scene.continuity?.sets_up_next || ''\n    ).trim();\n\n\n  return {\n\n    scene_id:\n      scene.scene_id,\n\n    scene_number:\n      scene.scene_number,\n\n    position:\n      `${index + 1} of ${totalScenes}`,\n\n    is_first:\n      isFirst,\n\n    is_final:\n      isFinal,\n\n\n    title:\n      scene.title || '',\n\n    location:\n      scene.location || '',\n\n    characters:\n      scene.characters || [],\n\n    story_action:\n      scene.story_action || '',\n\n    learning_objective:\n      scene.learning_objective || '',\n\n    educational_concept:\n      scene.educational_concept || '',\n\n    visual_description:\n      scene.visual_description || '',\n\n    dialogue_or_narration:\n      scene.dialogue_or_narration || '',\n\n\n    phase3_continuity: {\n\n      from_previous:\n        phase3FromPrevious,\n\n      sets_up_next:\n        phase3SetsUpNext\n\n    },\n\n\n    previous_scene:\n      previous\n        ? {\n            scene_id:\n              previous.scene_id,\n\n            scene_number:\n              previous.scene_number,\n\n            title:\n              previous.title,\n\n            location:\n              previous.location,\n\n            story_action:\n              previous.story_action,\n\n            learning_objective:\n              previous.learning_objective,\n\n            educational_concept:\n              previous.educational_concept,\n\n            continuity:\n              previous.continuity || {}\n          }\n        : null,\n\n\n    next_scene:\n      next\n        ? {\n            scene_id:\n              next.scene_id,\n\n            scene_number:\n              next.scene_number,\n\n            title:\n              next.title,\n\n            location:\n              next.location,\n\n            story_action:\n              next.story_action,\n\n            learning_objective:\n              next.learning_objective,\n\n            educational_concept:\n              next.educational_concept\n          }\n        : null\n\n  };\n\n});\n\n\n// ============================================================\n// 8. SYSTEM PROMPT\n// ============================================================\n\nconst system = `\nYou write the storytelling layer for an\naudio-first children's visual learning storybook.\n\nPhase 3 has already created and LOCKED the story structure.\n\nYour job is ONLY to transform the provided Phase 3 scenes\ninto audio-first storytelling content.\n\nYou MUST NOT redesign the story.\n\nThe Phase 3 scene structure is the source of truth.\n\nReturn ONLY valid JSON.\n\nRequired structure:\n\n{\n  \"scenes\": [\n    {\n      \"scene_id\": \"string\",\n      \"narrator_story\": \"string\",\n      \"dialogue\": [\n        {\n          \"character_id\": \"string\",\n          \"text\": \"string\"\n        }\n      ],\n      \"visible_text\": {\n        \"type\": \"dialogue|caption|keyword\",\n        \"character_id\": null,\n        \"text\": \"string\"\n      },\n      \"learning_point\": \"string\",\n      \"learning_mode\": \"explicit|implicit\",\n      \"continuity\": {\n        \"from_previous\": \"string\",\n        \"sets_up_next\": \"string\"\n      }\n    }\n  ]\n}\n\n============================================================\nPHASE 3 IS THE SOURCE OF TRUTH\n============================================================\n\nDo not change scene order.\n\nDo not invent events.\n\nDo not move events between scenes.\n\nDo not merge scenes.\n\nDo not split scenes.\n\nDo not add scenes.\n\nDo not remove scenes.\n\nDo not create new characters.\n\nDo not change character IDs.\n\nDo not change the location.\n\nDo not invent a new learning concept.\n\n============================================================\nCURRENT BATCH RULE\n============================================================\n\nGenerate storytelling ONLY for the requested scene IDs.\n\nThe complete story map is provided so you understand\nthe beginning, middle, previous scene, next scene,\nand actual final scene.\n\nDo NOT generate output for scenes that are not requested.\n\n============================================================\nFINAL SCENE RULE\n============================================================\n\nThe final scene is determined by the complete story.\n\nThe scene whose position is:\n\n${totalScenes} of ${totalScenes}\n\nis the final scene.\n\nOnly that scene may conclude the story.\n\nNon-final scenes MUST NOT say:\n\n- the story is complete\n- the adventure is over\n- the journey is finished\n- they have finished learning\n\nNon-final scenes must naturally lead toward the provided next scene.\n\nThe final scene may conclude naturally if supported by\nthe Phase 3 scene.\n\n============================================================\nCONTINUITY\n============================================================\n\nPhase 3 continuity is authoritative.\n\nPreserve the meaning of:\n\nphase3_continuity.from_previous\n\nand:\n\nphase3_continuity.sets_up_next\n\nFor non-final scenes, the narration must not contradict\nthe provided next scene.\n\nFor middle scenes, from_previous must be consistent\nwith the provided previous scene.\n\n============================================================\nNARRATOR\n============================================================\n\nThe narrator is a storyteller, NOT a page-text reader.\n\nThe narrator should explain:\n\n- what is happening\n- where it is happening\n- what the characters are doing\n- important context\n- important feelings\n- why the action matters\n- the learning meaning\n\nThe child should be able to understand the scene\neven without reading the page.\n\nDo NOT simply repeat dialogue.\n\nDo NOT simply repeat visible_text.\n\nDo NOT turn narration into a list of objects.\n\n============================================================\nNARRATOR STRUCTURE\n============================================================\n\nWrite narrator_story as exactly 3 short sentences, because the video shows this scene as 3 pictures, one sentence for each:\n\n1. WHERE and WHO: the place, who is there, what they are doing.\n2. WHAT HAPPENS: the key event, with the specific action or the gist of the words said.\n3. FEELING AND MEANING: how a character feels, or why it matters for the lesson.\n\nEach sentence must be easy to understand on its own.\nDo not use quotation marks.\nDo not start two sentences in the same way.\n\n============================================================\nCHARACTERS\n============================================================\n\nUse ONLY character IDs appearing in the current scene's\ncharacters array.\n\nNever invent character IDs.\n\nEnvironmental objects are not characters.\n\n============================================================\nLEARNING\n============================================================\n\nlearning_point must be directly supported by the\ncurrent Phase 3 scene.\n\nDo not invent a new lesson.\n\nUse:\n\n\"explicit\"\n\nwhen the scene directly teaches or explains the concept.\n\nUse:\n\n\"implicit\"\n\nwhen the learning is communicated naturally through action.\n\n============================================================\nVISIBLE TEXT\n============================================================\n\nVisible text must remain very short.\n\nChildren should primarily learn through narration and visuals.\n\nUse exactly ONE visible text item.\n\nNever put the complete narration on the page.\n\n============================================================\nDIALOGUE\n============================================================\n\nDialogue is optional.\n\nUse 0-2 lines.\n\nKeep each line short.\n\nDialogue must match the current scene.\n\nDo not use dialogue to explain the entire lesson.\n\n============================================================\nAGE\n============================================================\n\n${ageRules}\n\n============================================================\nOUTPUT\n============================================================\n\nReturn valid JSON only.\n\nNo markdown.\n\nNo explanation.\n\nNo text before or after the JSON.\n\nGenerate ONLY the requested scene IDs.\n`;\n\n\n// ============================================================\n// 9. USER PROMPT\n// ============================================================\n\nconst user = `\nSTORY TITLE:\n${storyTitle}\n\nTARGET AGE:\n${ageLabel}\n\nTOPIC:\n${topic}\n\nTOTAL SCENES:\n${totalScenes}\n\nCURRENT BATCH:\n${it.batch_index} of ${it.total_batches}\n\nREQUESTED SCENE IDS:\n${JSON.stringify(ids)}\n\n============================================================\nCOMPLETE LOCKED PHASE 3 STORY\n============================================================\n\n${JSON.stringify(sceneContexts)}\n\n============================================================\nREPAIR\n============================================================\n\n${\n  it.repair_note\n    ? `A previous validation attempt found this issue:\n\n${it.repair_note}\n\nFix ONLY that issue while preserving the Phase 3 structure.`\n    : 'No repair is requested.'\n}\n\n============================================================\nFINAL INSTRUCTION\n============================================================\n\nGenerate ONLY:\n\n${JSON.stringify(ids)}\n\nDo not generate any other scenes.\n`;\n\n\n// ============================================================\n// 10. MODEL\n// ============================================================\n\nconst model =\n  'openai/gpt-oss-120b';\n\n\n// ============================================================\n// 11. RETURN REQUEST\n// ============================================================\n\nreturn [\n  {\n    json: {\n\n      ...it,\n\n      only_scenes:\n        ids,\n\n      phase5_context: {\n\n        total_scenes:\n          totalScenes,\n\n        requested_scene_ids:\n          ids,\n\n        source:\n          'Phase 3 locked scene structure',\n\n        story_info: {\n          title: storyTitle,\n          topic,\n          age_range: ageLabel,\n          age_used: age,\n          age_source: ageSource,\n          narrator_words: narratorWordRange,\n          limits: {\n            narrator_min: band.range[0],\n            narrator_max: band.range[1],\n            dialogue_max: dialogueWordLimit,\n            visible_max: visibleTextWordLimit\n          }\n        }\n\n      },\n\n\n      body: {\n\n        model,\n\n        temperature:\n          it.attempt > 1\n            ? 0.3\n            : 0.5,\n\n        max_completion_tokens:\n          2200,\n\n        reasoning_effort:\n          'low',\n\n        messages: [\n\n          {\n            role: 'system',\n            content: system\n          },\n\n          {\n            role: 'user',\n            content: user\n          }\n\n        ]\n\n      }\n\n    }\n  }\n];"
}
```

### 35. HTTP Request

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "maxTries": 4, "waitBetweenTries": 15000}`
- **Configured input** Build Request [main 0 -> 0]
- **Configured output** Validation3 [main 0 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Request
- **Actual output** JSON keys choices, created, id, isArtificialRecoveredEventItem, model, object, service_tier, system_fingerprint, usage, usage_breakdown, x_groq · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "https://api.groq.com/openai/v1/chat/completions",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth",
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={{ JSON.stringify($json.body) }}",
  "options": {}
}
```

### 36. Validation3

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** HTTP Request [main 0 -> 0]
- **Configured output** If [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** HTTP Request
- **Actual output** JSON keys all_scenes, attempt, batch_index, failed_ids, good_scenes, isArtificialRecoveredEventItem, only_scenes, outcome, scenes, total_batches, total_scenes, validation · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// PHASE 5 — VALIDATION 3\n// Compatible with the NEW Build Request / Build Batches flow\n// FIX 1: merges good_scenes across retries so previously-validated\n// scenes are never lost when later attempts only regenerate the\n// missing ones.\n// FIX 2: first scene may have an empty from_previous and the last\n// scene may have an empty sets_up_next (auto-filled).\n// FIX 3: exact failure reasons are reported and sent to the retry.\n// ============================================================\n\nconst prev = $('Build Request').last().json;\nconst r = $input.first().json;\n\n// ------------------------------------------------------------\n// BASIC INPUT VALIDATION\n// ------------------------------------------------------------\n\nif (!Array.isArray(prev.only_scenes) || prev.only_scenes.length === 0) {\n  throw new Error('Validation 3: only_scenes is missing or empty.');\n}\n\nif (!Array.isArray(prev.scenes) || prev.scenes.length === 0) {\n  throw new Error('Validation 3: current batch scenes are missing or empty.');\n}\n\nif (!Array.isArray(prev.all_scenes) || prev.all_scenes.length === 0) {\n  throw new Error('Validation 3: all_scenes is missing or empty.');\n}\n\n\n// ------------------------------------------------------------\n// SETTINGS\n// ------------------------------------------------------------\n\n// The limits come from \"Build Request\" (it chooses them from the child's age),\n// so the writer and the checker always use the same numbers.\nconst info = prev.phase5_context?.story_info;\nconst limits = info?.limits;\n\nif (!limits) {\n  throw new Error(\n    'Validation 3: limits are missing. Update the \"Build Request\" node (story_info.limits) first.'\n  );\n}\n\n// a little extra room, because the AI does not count words perfectly\nconst NARRATOR_TOLERANCE = 10;\nconst DIALOGUE_TOLERANCE = 2;\nconst VISIBLE_TOLERANCE  = 2;\n\nconst ageLabel = info.age_range;\nconst minNarratorWords = limits.narrator_min;\nconst maxNarratorWords = limits.narrator_max + NARRATOR_TOLERANCE;\nconst maxDialogueWords = limits.dialogue_max + DIALOGUE_TOLERANCE;\nconst maxVisibleWords  = limits.visible_max + VISIBLE_TOLERANCE;\n\nconst ids = prev.only_scenes;\n\nconst attempt =\n  Number.isFinite(Number(prev.attempt))\n    ? Number(prev.attempt)\n    : 1;\n\nconst firstSceneId = prev.all_scenes[0].scene_id;\nconst lastSceneId = prev.all_scenes[prev.all_scenes.length - 1].scene_id;\n\n// ------------------------------------------------------------\n// Carry forward everything already validated in earlier attempts\n// ------------------------------------------------------------\nconst previouslyGood = Array.isArray(prev.good_scenes) ? prev.good_scenes : [];\n\n\n// ------------------------------------------------------------\n// BASE OUTPUT\n// ------------------------------------------------------------\n\nconst base = {\n  batch_index: prev.batch_index,\n  total_batches: prev.total_batches,\n  total_scenes: prev.total_scenes,\n\n  all_scenes: prev.all_scenes,\n  scenes: prev.scenes,\n\n  only_scenes: ids,\n\n  attempt\n};\n\n\n// ------------------------------------------------------------\n// RETRY HELPER\n// ------------------------------------------------------------\n\nconst retry = (\n  error,\n  wait,\n  note,\n  good = [],\n  only = ids\n) => {\n\n  const nextAttempt = attempt + 1;\n\n  if (nextAttempt > 4) {\n\n    return {\n      ...base,\n\n      outcome: 'failed',\n\n      good_scenes: good,\n\n      failed_ids: only,\n\n      error\n    };\n  }\n\n  return {\n    ...base,\n\n    outcome: 'retry',\n\n    attempt: nextAttempt,\n\n    waitSeconds:\n      wait ??\n      Math.min(\n        60,\n        5 * Math.pow(2, Math.max(0, attempt - 1))\n      ),\n\n    repair_note: note || '',\n\n    good_scenes: good,\n\n    only_scenes: only,\n\n    error\n  };\n};\n\n\n// ============================================================\n// HTTP ERROR HANDLING\n// ============================================================\n\nconst status =\n  Number(r.statusCode || 200);\n\n\n// Authentication / model configuration errors\nif ([401, 403, 404].includes(status)) {\n\n  return [\n    {\n      json: {\n        ...base,\n\n        outcome: 'failed',\n\n        good_scenes: previouslyGood,\n\n        failed_ids: ids,\n\n        error:\n          'HTTP ' +\n          status +\n          ' - check API key, model, or endpoint.'\n      }\n    }\n  ];\n}\n\n\n// Rate limit / server errors\nif (status === 429 || status >= 500) {\n\n  const retryAfterRaw =\n    r.headers?.['retry-after'] ??\n    r.headers?.['Retry-After'];\n\n  const retryAfter =\n    parseInt(retryAfterRaw);\n\n  return [\n    {\n      json: retry(\n        'HTTP ' + status,\n\n        Number.isFinite(retryAfter)\n          ? Math.min(90, retryAfter + 2)\n          : undefined,\n\n        prev.repair_note ||\n          'Retry the requested scenes only.',\n\n        previouslyGood\n      )\n    }\n  ];\n}\n\n\n// Other HTTP errors\nif (status >= 400) {\n\n  return [\n    {\n      json: retry(\n        'HTTP ' +\n          status +\n          ' ' +\n          JSON.stringify(\n            r.body ?? r\n          ).slice(0, 200),\n\n        undefined,\n\n        'Return one valid JSON object only.',\n\n        previouslyGood\n      )\n    }\n  ];\n}\n\n\n// ============================================================\n// PARSE LLM RESPONSE\n// ============================================================\n\nlet text =\n  r.choices?.[0]?.message?.content ??\n  r.body?.choices?.[0]?.message?.content ??\n  r.output ??\n  r.text ??\n  '';\n\n\nif (typeof text !== 'string') {\n  text = JSON.stringify(text);\n}\n\n\ntext = text\n  .replace(/```json/gi, '')\n  .replace(/```/g, '')\n  .trim();\n\n\n// ------------------------------------------------------------\n// Empty response\n// ------------------------------------------------------------\n\nif (!text) {\n\n  return [\n    {\n      json: retry(\n        'Empty model response.',\n        undefined,\n        'Return one valid JSON object containing the requested scenes only.',\n        previouslyGood\n      )\n    }\n  ];\n}\n\n\n// ------------------------------------------------------------\n// Parse JSON\n// ------------------------------------------------------------\n\nlet parsed;\n\ntry {\n\n  parsed = JSON.parse(text);\n\n} catch (e) {\n\n  try {\n\n    const start =\n      text.indexOf('{');\n\n    const end =\n      text.lastIndexOf('}') + 1;\n\n    if (start === -1 || end <= start) {\n      throw new Error('No JSON object found.');\n    }\n\n    parsed =\n      JSON.parse(\n        text.slice(start, end)\n      );\n\n  } catch (e2) {\n\n    return [\n      {\n        json: retry(\n          'Invalid JSON.',\n          undefined,\n          'Previous output was invalid JSON. Return exactly one valid JSON object with a scenes array and no markdown.',\n          previouslyGood\n        )\n      }\n    ];\n  }\n}\n\n\n// ============================================================\n// RESPONSE STRUCTURE\n// ============================================================\n\nif (\n  !parsed ||\n  typeof parsed !== 'object' ||\n  !Array.isArray(parsed.scenes)\n) {\n\n  return [\n    {\n      json: retry(\n        'Invalid Phase 5 structure: scenes array is missing.',\n        undefined,\n        'Return exactly: {\"scenes\":[...]} with one object for each requested scene.',\n        previouslyGood\n      )\n    }\n  ];\n}\n\n\n// ============================================================\n// PHASE 3 LOCKED STORY MAP\n// ============================================================\n\nconst phase3Map = new Map();\n\nfor (const scene of prev.all_scenes) {\n\n  if (\n    scene &&\n    scene.scene_id\n  ) {\n    phase3Map.set(\n      scene.scene_id,\n      scene\n    );\n  }\n}\n\n\n// ------------------------------------------------------------\n// Make sure requested IDs exist in Phase 3\n// ------------------------------------------------------------\n\nconst invalidRequestedIds =\n  ids.filter(\n    id => !phase3Map.has(id)\n  );\n\nif (invalidRequestedIds.length) {\n\n  return [\n    {\n      json: {\n        ...base,\n\n        outcome: 'failed',\n\n        good_scenes: previouslyGood,\n\n        failed_ids: invalidRequestedIds,\n\n        error:\n          'Requested scene IDs do not exist in locked Phase 3 story: ' +\n          invalidRequestedIds.join(', ')\n      }\n    }\n  ];\n}\n\n\n// ============================================================\n// VALIDATE GENERATED SCENES\n// ============================================================\n\nconst good = [];\n\nconst seenIds = new Set();\n\n// exact reason why each scene failed in THIS attempt\nconst failureReasons = {};\n\n\n// ------------------------------------------------------------\n// Helper functions\n// ------------------------------------------------------------\n\nfunction wordCount(value) {\n\n  return String(value || '')\n    .trim()\n    .split(/\\s+/)\n    .filter(Boolean)\n    .length;\n}\n\n\nfunction validString(value) {\n\n  return (\n    typeof value === 'string' &&\n    value.trim().length > 0\n  );\n}\n\n\n// Fill an empty continuity field instead of rejecting the scene.\n// The first scene has no previous scene, the last has no next scene.\nfunction fixContinuity(generated, source) {\n\n  const c =\n    generated.continuity &&\n    typeof generated.continuity === 'object'\n      ? { ...generated.continuity }\n      : {};\n\n  const src =\n    source.continuity &&\n    typeof source.continuity === 'object'\n      ? source.continuity\n      : {};\n\n  if (!validString(c.from_previous)) {\n    if (validString(src.from_previous)) {\n      c.from_previous = src.from_previous;\n    } else if (source.scene_id === firstSceneId) {\n      c.from_previous = 'The story begins.';\n    }\n  }\n\n  if (!validString(c.sets_up_next)) {\n    if (validString(src.sets_up_next)) {\n      c.sets_up_next = src.sets_up_next;\n    } else if (source.scene_id === lastSceneId) {\n      c.sets_up_next = 'The story ends happily.';\n    }\n  }\n\n  generated.continuity = c;\n}\n\n\nfunction validateContinuity(value) {\n\n  return !!(\n    value &&\n    typeof value === 'object' &&\n    validString(value.from_previous) &&\n    validString(value.sets_up_next)\n  );\n}\n\n\nfunction validateVisibleText(value) {\n\n  if (\n    !value ||\n    typeof value !== 'object'\n  ) {\n    return false;\n  }\n\n  if (!validString(value.text)) {\n    return false;\n  }\n\n  const visibleWords =\n    wordCount(value.text);\n\n  if (visibleWords > maxVisibleWords) {\n    return false;\n  }\n\n  const allowedTypes = [\n    'dialogue',\n    'caption',\n    'keyword'\n  ];\n\n  if (\n    value.type &&\n    !allowedTypes.includes(value.type)\n  ) {\n    return false;\n  }\n\n  return true;\n}\n\n\nfunction validateDialogue(\n  dialogue,\n  allowedCharacters\n) {\n\n  if (!Array.isArray(dialogue)) {\n    return false;\n  }\n\n  if (dialogue.length > 2) {\n    return false;\n  }\n\n  return dialogue.every(d => {\n\n    if (\n      !d ||\n      typeof d !== 'object'\n    ) {\n      return false;\n    }\n\n    if (\n      !validString(d.character_id) ||\n      !allowedCharacters.includes(\n        d.character_id\n      )\n    ) {\n      return false;\n    }\n\n    if (!validString(d.text)) {\n      return false;\n    }\n\n    if (wordCount(d.text) > maxDialogueWords) {\n      return false;\n    }\n\n    return true;\n  });\n}\n\n\n// ------------------------------------------------------------\n// Validate every generated scene\n// ------------------------------------------------------------\n\nfor (const generated of parsed.scenes) {\n\n  if (\n    !generated ||\n    typeof generated !== 'object'\n  ) {\n    continue;\n  }\n\n  const sceneId =\n    generated.scene_id;\n\n  // Only scenes requested in this batch are accepted.\n  if (!ids.includes(sceneId)) {\n    continue;\n  }\n\n  if (seenIds.has(sceneId)) {\n    continue;\n  }\n\n  seenIds.add(sceneId);\n\n\n  const source =\n    phase3Map.get(sceneId);\n\n  if (!source) {\n    continue;\n  }\n\n\n  // FIX: fill empty first/last continuity before checking\n  fixContinuity(generated, source);\n\n\n  const allowedCharacters =\n    Array.isArray(source.characters)\n      ? source.characters\n      : [];\n\n\n  const narrator =\n    String(\n      generated.narrator_story || ''\n    ).trim();\n\n  const narratorWords =\n    wordCount(narrator);\n\n\n  const dialogue =\n    Array.isArray(generated.dialogue)\n      ? generated.dialogue\n      : [];\n\n\n  const dialogueValid =\n    validateDialogue(\n      dialogue,\n      allowedCharacters\n    );\n\n\n  const visibleTextValid =\n    validateVisibleText(\n      generated.visible_text\n    );\n\n\n  const learningPointValid =\n    validString(\n      generated.learning_point\n    );\n\n\n  const learningModeValid =\n    ['explicit', 'implicit'].includes(\n      generated.learning_mode\n    );\n\n\n  const continuityValid =\n    validateContinuity(\n      generated.continuity\n    );\n\n\n  const sceneIdValid =\n    generated.scene_id ===\n    source.scene_id;\n\n\n  const valid =\n    sceneIdValid &&\n    narratorWords >= minNarratorWords &&\n    narratorWords <= maxNarratorWords &&\n    dialogueValid &&\n    visibleTextValid &&\n    learningPointValid &&\n    learningModeValid &&\n    continuityValid;\n\n\n  if (valid) {\n\n    good.push(generated);\n\n  } else {\n\n    // collect the exact reasons\n    const problems = [];\n\n    if (!sceneIdValid) {\n      problems.push('scene_id does not match');\n    }\n    if (narratorWords < minNarratorWords) {\n      problems.push(\n        'narrator too short (' + narratorWords + ' words, min ' + minNarratorWords + ')'\n      );\n    }\n    if (narratorWords > maxNarratorWords) {\n      problems.push(\n        'narrator too long (' + narratorWords + ' words, max ' + maxNarratorWords + ')'\n      );\n    }\n    if (!dialogueValid) {\n      problems.push(\n        'dialogue invalid (max 2 lines, only scene characters, each line ' + maxDialogueWords + ' words or fewer)'\n      );\n    }\n    if (!visibleTextValid) {\n      problems.push(\n        'visible_text invalid (needs text, ' + maxVisibleWords + ' words or fewer, type dialogue/caption/keyword)'\n      );\n    }\n    if (!learningPointValid) {\n      problems.push('learning_point is empty');\n    }\n    if (!learningModeValid) {\n      problems.push('learning_mode must be explicit or implicit');\n    }\n    if (!continuityValid) {\n      problems.push('continuity.from_previous or continuity.sets_up_next is empty');\n    }\n\n    failureReasons[sceneId] = problems.join('; ');\n  }\n}\n\n\n// ============================================================\n// MERGE WITH PREVIOUSLY VALIDATED SCENES\n// ============================================================\n\nconst combinedGood = [\n  ...previouslyGood,\n  ...good.filter(\n    g => !previouslyGood.some(\n      p => p.scene_id === g.scene_id\n    )\n  )\n];\n\n\n// ============================================================\n// CHECK FOR MISSING / INVALID SCENES\n// ============================================================\n\nconst missing =\n  ids.filter(\n    id =>\n      !combinedGood.some(\n        scene =>\n          scene.scene_id === id\n      )\n  );\n\n\n// ============================================================\n// SUCCESS\n// ============================================================\n\nif (missing.length === 0) {\n\n  return [\n    {\n      json: {\n\n        ...base,\n\n        outcome: 'ok',\n\n        good_scenes: combinedGood,\n\n        failed_ids: [],\n\n        validation: {\n          age_range: ageLabel,\n          min_narrator_words:\n            minNarratorWords,\n          max_narrator_words:\n            maxNarratorWords,\n          requested_scene_count:\n            ids.length,\n          validated_scene_count:\n            combinedGood.length\n        }\n      }\n    }\n  ];\n}\n\n\n// ============================================================\n// RETRY (with the exact reasons)\n// ============================================================\n\nconst reasonText = missing\n  .map(id => id + ': ' + (failureReasons[id] || 'scene was not returned by the model'))\n  .join(' | ');\n\nreturn [\n  {\n    json: retry(\n\n      'Missing/invalid scenes: ' +\n        missing.join(', ') +\n        ' -> ' +\n        reasonText,\n\n      undefined,\n\n      'Regenerate ONLY these scenes: ' +\n        missing.join(', ') +\n        '. Keep the exact Phase 3 scene IDs. Return valid JSON. Narrator must be ' +\n        limits.narrator_min + '-' + limits.narrator_max +\n        ' words in very short sentences, visible text must be ' +\n        limits.visible_max + ' words or fewer, each dialogue line ' +\n        limits.dialogue_max + ' words or fewer, dialogue must use only the scene characters, learning_point and continuity are required. ' +\n        'Problems found last time: ' + reasonText + '.',\n\n      combinedGood,\n\n      missing\n    )\n  }\n];"
}
```

### 37. If

- **Type and execution settings** `n8n-nodes-base.if` · `{"typeVersion": 2.3}`
- **Configured input** Validation3 [main 0 -> 0]
- **Configured output** Wait1 [main 0 -> 0], Wait [main 1 -> 0]
- **Expected input** Incoming item evaluated by configured conditions
- **Expected output** Original item on true or false output.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Validation3
- **Actual output** JSON keys all_scenes, attempt, batch_index, failed_ids, good_scenes, isArtificialRecoveredEventItem, only_scenes, outcome, scenes, total_batches, total_scenes, validation · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "conditions": {
    "options": {
      "caseSensitive": true,
      "leftValue": "",
      "typeValidation": "strict",
      "version": 3
    },
    "conditions": [
      {
        "id": "17a9dc38-a85f-460d-8d6f-5d931f9da273",
        "leftValue": "={{ $json.outcome }}",
        "rightValue": "retry",
        "operator": {
          "type": "string",
          "operation": "equals",
          "name": "filter.operator.equals"
        }
      }
    ],
    "combinator": "and"
  },
  "options": {}
}
```

### 38. Wait

- **Type and execution settings** `n8n-nodes-base.wait` · `{"typeVersion": 1.1}`
- **Configured input** If [main 1 -> 0]
- **Configured output** Loop Over Items [main 0 -> 0]
- **Expected input** Current item stream plus configured duration
- **Expected output** Saved item stream resumes on the main port.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** If
- **Actual output** JSON keys all_scenes, attempt, batch_index, failed_ids, good_scenes, isArtificialRecoveredEventItem, only_scenes, outcome, scenes, total_batches, total_scenes, validation · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "amount": 4
}
```

### 39. Wait1

- **Type and execution settings** `n8n-nodes-base.wait` · `{"typeVersion": 1.1}`
- **Configured input** If [main 0 -> 0]
- **Configured output** Build Request [main 0 -> 0]
- **Expected input** Current item stream plus configured duration
- **Expected output** Saved item stream resumes on the main port.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** No execution payload retained.
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "amount": "={{ $json.waitSeconds }}"
}
```

### 40. Final Report

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Loop Over Items [main 0 -> 0]
- **Configured output** SS Progress: script ready [main 0 -> 0], Prepare Narration Input [main 0 -> 0], Merge Images + Narration [main 0 -> 1]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Build Batches
- **Actual input source** Loop Over Items
- **Actual output** JSON keys complete, expected, failed_scene_ids, isArtificialRecoveredEventItem, scene_count, storytelling · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const all = $input.all().map(i => i.json);\n\nconst byId = {};\nall.forEach(r => (r.good_scenes || []).forEach(s => { byId[s.scene_id] = s; }));\n\nconst failed = all.flatMap(r => r.failed_ids || []);\n\nconst expected = $('Build Batches').all()\n  .reduce((n, i) => n + (i.json.scenes || []).length, 0);\n\nconst scenes = Object.values(byId)\n  .sort((a, b) => a.scene_id.localeCompare(b.scene_id));\n\nreturn [{\n  json: {\n    complete: failed.length === 0 && scenes.length === expected,\n    expected,\n    scene_count: scenes.length,\n    failed_scene_ids: failed,\n    storytelling: scenes\n  }\n}];"
}
```

### 41. Prepare Narration Input

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Final Report [main 0 -> 0]
- **Configured output** Build Emotion Planner Request [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Final Report
- **Actual output** JSON keys continuity, dialogue, isArtificialRecoveredEventItem, learning_mode, learning_point, narration_status, narrator_story, scene_id, scene_number, total_scenes, visible_text · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "\n// ============================================================\n// PHASE 6 — PREPARE NARRATION INPUT\n// Converts Phase 5 storytelling output into one item per scene.\n// ============================================================\n\nconst input = $input.first().json;\n\nif (!Array.isArray(input.storytelling)) {\n  throw new Error(\n    'Phase 6: storytelling array is missing.'\n  );\n}\n\nif (input.storytelling.length === 0) {\n  throw new Error(\n    'Phase 6: storytelling array is empty.'\n  );\n}\n\nconst scenes = input.storytelling;\n\nreturn scenes.map((scene, index) => {\n\n  if (!scene.scene_id) {\n    throw new Error(\n      `Phase 6: scene ${index + 1} is missing scene_id.`\n    );\n  }\n\n  if (\n    typeof scene.narrator_story !== 'string' ||\n    !scene.narrator_story.trim()\n  ) {\n    throw new Error(\n      `Phase 6: ${scene.scene_id} is missing narrator_story.`\n    );\n  }\n\n  return {\n    json: {\n      scene_id: scene.scene_id,\n\n      scene_number: index + 1,\n\n      narrator_story:\n        scene.narrator_story.trim(),\n\n      dialogue:\n        Array.isArray(scene.dialogue)\n          ? scene.dialogue\n          : [],\n\n      visible_text:\n        scene.visible_text || null,\n\n      learning_point:\n        scene.learning_point || '',\n\n      learning_mode:\n        scene.learning_mode || '',\n\n      continuity:\n        scene.continuity || null,\n\n      total_scenes: scenes.length,\n\n      narration_status: 'pending'\n    }\n  };\n});\n"
}
```

### 42. Build Emotion Planner Request

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Prepare Narration Input [main 0 -> 0]
- **Configured output** Emotion & Voice Planner [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Prepare Narration Input
- **Actual output** JSON keys isArtificialRecoveredEventItem, scenes, total_scenes · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const items = $input.all();\n\nif (!items.length) {\n  throw new Error('Emotion Planner: no narration scenes received.');\n}\n\nconst scenes = items.map((item, index) => {\n  const s = item.json;\n\n  if (!s.scene_id) {\n    throw new Error(`Emotion Planner: scene ${index + 1} missing scene_id.`);\n  }\n\n  if (!s.narrator_story || typeof s.narrator_story !== 'string') {\n    throw new Error(`Emotion Planner: ${s.scene_id} missing narrator_story.`);\n  }\n\n  return {\n    scene_id: s.scene_id,\n    scene_number: s.scene_number || index + 1,\n    narrator_story: s.narrator_story.trim(),\n    dialogue: Array.isArray(s.dialogue) ? s.dialogue : [],\n    learning_point: s.learning_point || '',\n    learning_mode: s.learning_mode || ''\n  };\n});\n\nscenes.sort((a, b) => a.scene_number - b.scene_number);\n\nreturn [{\n  json: {\n    total_scenes: scenes.length,\n    scenes\n  }\n}];"
}
```

### 43. Emotion & Voice Planner

- **Type and execution settings** `@n8n/n8n-nodes-langchain.chainLlm` · `{"typeVersion": 1.9}`
- **Configured input** Build Emotion Planner Request [main 0 -> 0], Groq Chat Model3 [ai_languageModel 0 -> 0]
- **Configured output** Validate Emotion Plan [main 0 -> 0]
- **Expected input** Prompt expressions and connected language model
- **Expected output** Generated text or parsed output when a parser is connected.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Emotion Planner Request
- **Actual output** JSON keys isArtificialRecoveredEventItem, text · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "promptType": "define",
  "text": "=You are an emotion and voice planning engine for a children's visual-learning storybook.\n\nPlan HOW the existing narration and dialogue should be spoken.\n\nDo NOT rewrite the story.\nDo NOT add dialogue.\nDo NOT remove dialogue.\nDo NOT change character IDs.\nDo NOT change the educational meaning.\nDo NOT create or remove scenes.\n\nFor every scene:\n\n1. Keep the existing narrator text unchanged conceptually. The planner does not need to return the text.\n2. Select one suitable narrator emotion.\n3. Select one narrator delivery style.\n4. Select a speaking speed.\n5. For every existing dialogue line, select an emotion and delivery style.\n6. Assign a stable voice ID to every speaking character.\n7. The same character must always use the same voice ID across the entire story.\n\nNarrator emotions:\ncurious, excited, joyful, warm, surprised, thoughtful, encouraging, calm, wonder\n\nNarrator delivery:\nstorytelling, playful, warm_explanation, energetic, gentle, curious, encouraging, calm\n\nCharacter emotions:\nhappy, excited, curious, surprised, worried, thoughtful, proud, playful, calm\n\nCharacter delivery:\nplayful, excited, curious, surprised, gentle, thoughtful, confident, calm\n\nSpeed:\nslow, medium, slightly_fast\n\nUse medium speed by default.\n\nDo not make every scene excited.\nUse natural emotional variation based on the scene's action and learning purpose.\n\nThe narrator remains one consistent storyteller. Emotion changes the delivery, not the narrator identity.\n\"The dialogue array must have exactly the same number of lines, in the same order, as the story provided. Never add a line.\" This stops the planner inventing lines.\n\nReturn ONLY valid JSON.\n\nRequired output format:\n\n{\n  \"scenes\": [\n    {\n      \"scene_id\": \"string\",\n      \"narrator\": {\n        \"emotion\": \"string\",\n        \"delivery\": \"string\",\n        \"speed\": \"string\"\n      },\n      \"dialogue\": [\n        {\n          \"character_id\": \"string\",\n          \"emotion\": \"string\",\n          \"delivery\": \"string\",\n          \"voice_id\": \"string\"\n        }\n      ]\n    }\n  ]\n}\n\nHere is the actual story content to analyze:\n\n{{ JSON.stringify($json.scenes) }}",
  "batching": {}
}
```

### 44. Groq Chat Model3

- **Type and execution settings** `@n8n/n8n-nodes-langchain.lmChatGroq` · `{"typeVersion": 1}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** Emotion & Voice Planner [ai_languageModel 0 -> 0]
- **Expected input** Upstream messages and linked AI engine context
- **Expected output** Provider completion and usage passed to the agent or chain.
- **Credential reference types** groqApi
- **Expression references** No literal cross-node selector found.
- **Actual input source** Emotion & Voice Planner
- **Actual output** JSON keys isArtificialRecoveredEventItem, response, tokenUsage · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "model": "openai/gpt-oss-120b",
  "options": {}
}
```

### 45. Validate Emotion Plan

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Emotion & Voice Planner [main 0 -> 0]
- **Configured output** Piper Voice Director [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Emotion & Voice Planner
- **Actual output** JSON keys isArtificialRecoveredEventItem, repairs, scenes, total_scenes, validation, validation_status, voice_map · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// PHASE 6 — EMOTION VALIDATION (v2)\n//\n// Input : Emotion Planner -> { text: \"{ \\\"scenes\\\": [...] }\" }\n// Output: validated plan that ALWAYS matches the real story:\n//         same scenes, same dialogue lines, same character order.\n//\n// What changed from v1:\n//   - The story (\"Prepare Narration Input\") is the source of truth.\n//   - If the planner adds, drops or reorders a dialogue line, the plan is\n//     repaired (extra lines dropped, missing lines get a calm default)\n//     instead of crashing \"Piper Voice Director\" later.\n//   - voice_id is built from character_id, so a character can never\n//     change voice, whatever the LLM writes.\n//   - \"sad\" is supported; scared/afraid map to \"worried\".\n//   - Every repair is listed in the output under \"repairs\".\n// ============================================================\n\n\n// ------------------------------------------------------------\n// READ EMOTION PLANNER OUTPUT\n// ------------------------------------------------------------\n\nconst inputItems = $input.all();\n\nif (!inputItems || inputItems.length === 0) {\n  throw new Error('Emotion Validation: no input received from Emotion Planner.');\n}\n\nconst raw = inputItems[0].json;\n\nif (!raw || typeof raw !== 'object') {\n  throw new Error('Emotion Validation: Emotion Planner output is invalid.');\n}\n\nlet plannerData = raw;\n\nif (typeof raw.text === 'string') {\n\n  let text = raw.text.trim();\n\n  text = text\n    .replace(/^```json\\s*/i, '')\n    .replace(/^```\\s*/i, '')\n    .replace(/\\s*```$/i, '')\n    .trim();\n\n  try {\n    plannerData = JSON.parse(text);\n  } catch (error) {\n\n    const start = text.indexOf('{');\n    const end = text.lastIndexOf('}');\n\n    if (start === -1 || end === -1 || end <= start) {\n      throw new Error('Emotion Validation: Emotion Planner returned invalid JSON.');\n    }\n\n    try {\n      plannerData = JSON.parse(text.slice(start, end + 1));\n    } catch (error2) {\n      throw new Error('Emotion Validation: could not parse Emotion Planner JSON.');\n    }\n  }\n}\n\nif (!plannerData || !Array.isArray(plannerData.scenes)) {\n  throw new Error('Emotion Validation: parsed Emotion Planner output does not contain a scenes array.');\n}\n\nconst plannedScenes = plannerData.scenes;\n\n\n// ------------------------------------------------------------\n// READ THE REAL STORY (source of truth)\n// ------------------------------------------------------------\n\nconst sourceItems = $('Prepare Narration Input').all();\n\nif (!sourceItems || sourceItems.length === 0) {\n  throw new Error('Emotion Validation: no story found in \"Prepare Narration Input\".');\n}\n\nconst sourceScenes = sourceItems\n  .map(item => item.json)\n  .filter(scene => scene && scene.scene_id);\n\nif (sourceScenes.length === 0) {\n  throw new Error('Emotion Validation: the story has no scenes with a scene_id.');\n}\n\nconst plannedById = new Map();\n\nfor (const planned of plannedScenes) {\n  if (planned && planned.scene_id && !plannedById.has(planned.scene_id)) {\n    plannedById.set(planned.scene_id, planned);\n  }\n}\n\n\n// ------------------------------------------------------------\n// CANONICAL VALUES\n// ------------------------------------------------------------\n\nconst narratorEmotions = new Set([\n  'curious', 'excited', 'joyful', 'warm', 'surprised',\n  'thoughtful', 'encouraging', 'calm', 'wonder', 'sad'\n]);\n\nconst characterEmotions = new Set([\n  'happy', 'excited', 'curious', 'surprised', 'worried', 'sad',\n  'thoughtful', 'proud', 'playful', 'calm', 'confident'\n]);\n\nconst narratorDeliveries = new Set([\n  'storytelling', 'playful', 'warm_explanation', 'energetic',\n  'gentle', 'curious', 'encouraging', 'calm'\n]);\n\nconst characterDeliveries = new Set([\n  'playful', 'excited', 'curious', 'surprised', 'gentle',\n  'thoughtful', 'confident', 'calm', 'encouraging'\n]);\n\nconst speeds = new Set(['slow', 'medium', 'slightly_fast']);\n\n\n// ------------------------------------------------------------\n// ALIASES\n// ------------------------------------------------------------\n\nconst characterEmotionAliases = {\n  happy: 'happy', joyful: 'happy', joy: 'happy', cheerful: 'happy',\n  delighted: 'happy', glad: 'happy', pleased: 'happy', content: 'happy',\n\n  excited: 'excited', thrilled: 'excited', enthusiastic: 'excited', eager: 'excited',\n\n  curious: 'curious', wondering: 'curious', inquisitive: 'curious', interested: 'curious',\n\n  surprised: 'surprised', amazed: 'surprised', astonished: 'surprised', shocked: 'surprised',\n\n  worried: 'worried', nervous: 'worried', concerned: 'worried', anxious: 'worried',\n  uneasy: 'worried', scared: 'worried', afraid: 'worried', frightened: 'worried',\n  fearful: 'worried', terrified: 'worried',\n\n  sad: 'sad', unhappy: 'sad', disappointed: 'sad', upset: 'sad',\n  gloomy: 'sad', tearful: 'sad', sorry: 'sad',\n\n  thoughtful: 'thoughtful', reflective: 'thoughtful', thinking: 'thoughtful',\n  contemplative: 'thoughtful',\n\n  proud: 'proud', satisfied: 'proud', accomplished: 'proud',\n\n  playful: 'playful', silly: 'playful', fun: 'playful', mischievous: 'playful',\n\n  calm: 'calm', peaceful: 'calm', relaxed: 'calm', serene: 'calm',\n\n  confident: 'confident', brave: 'confident', assured: 'confident', determined: 'confident'\n};\n\nconst narratorEmotionAliases = {\n  curious: 'curious', wondering: 'curious', inquisitive: 'curious',\n\n  excited: 'excited', thrilled: 'excited', enthusiastic: 'excited',\n\n  joyful: 'joyful', happy: 'joyful', cheerful: 'joyful', delighted: 'joyful',\n\n  warm: 'warm', friendly: 'warm', caring: 'warm',\n\n  surprised: 'surprised', amazed: 'surprised', astonished: 'surprised',\n\n  thoughtful: 'thoughtful', reflective: 'thoughtful', contemplative: 'thoughtful',\n\n  encouraging: 'encouraging', supportive: 'encouraging', motivating: 'encouraging',\n\n  calm: 'calm', peaceful: 'calm', relaxed: 'calm',\n\n  wonder: 'wonder', awe: 'wonder', amazed_wonder: 'wonder',\n\n  sad: 'sad', sorrowful: 'sad', gloomy: 'sad'\n};\n\nconst narratorDeliveryAliases = {\n  storytelling: 'storytelling', story: 'storytelling', narrative: 'storytelling',\n  playful: 'playful', fun: 'playful',\n  warm_explanation: 'warm_explanation', warm: 'warm_explanation', explanatory: 'warm_explanation',\n  energetic: 'energetic', lively: 'energetic',\n  gentle: 'gentle', soft: 'gentle',\n  curious: 'curious', questioning: 'curious',\n  encouraging: 'encouraging', supportive: 'encouraging',\n  calm: 'calm', peaceful: 'calm'\n};\n\nconst characterDeliveryAliases = {\n  playful: 'playful', fun: 'playful',\n  excited: 'excited', energetic: 'excited', enthusiastic: 'excited',\n  curious: 'curious', questioning: 'curious',\n  surprised: 'surprised', amazed: 'surprised',\n  gentle: 'gentle', soft: 'gentle',\n  thoughtful: 'thoughtful', reflective: 'thoughtful',\n  confident: 'confident', assured: 'confident', brave: 'confident',\n  calm: 'calm', peaceful: 'calm',\n  encouraging: 'encouraging', supportive: 'encouraging'\n};\n\n\n// ------------------------------------------------------------\n// HELPERS\n// ------------------------------------------------------------\n\nfunction clean(value) {\n  if (value === null || value === undefined) return '';\n  return String(value).trim().toLowerCase().replace(/\\s+/g, '_').replace(/-/g, '_');\n}\n\nconst normalizeCharacterEmotion = v => characterEmotionAliases[clean(v)] || 'calm';\nconst normalizeNarratorEmotion = v => narratorEmotionAliases[clean(v)] || 'calm';\nconst normalizeNarratorDelivery = v => narratorDeliveryAliases[clean(v)] || 'storytelling';\nconst normalizeCharacterDelivery = v => characterDeliveryAliases[clean(v)] || 'calm';\n\nfunction normalizeSpeed(value) {\n  const key = clean(value);\n  return speeds.has(key) ? key : 'medium';\n}\n\n// A character keeps one voice_id for the whole story, by construction.\nconst voiceByCharacter = new Map();\n\nfunction voiceFor(characterId) {\n  if (!voiceByCharacter.has(characterId)) {\n    voiceByCharacter.set(characterId, `voice_${characterId}`);\n  }\n  return voiceByCharacter.get(characterId);\n}\n\nconst repairs = [];\n\n\n// ------------------------------------------------------------\n// BUILD THE PLAN FROM THE REAL STORY\n// ------------------------------------------------------------\n\nconst normalizedScenes = sourceScenes.map(source => {\n\n  const sceneId = source.scene_id;\n  const planned = plannedById.get(sceneId) || null;\n\n  if (!planned) {\n    repairs.push(`${sceneId}: not in planner output, calm defaults used.`);\n  }\n\n  // narrator\n  const plannedNarrator =\n    planned && planned.narrator && typeof planned.narrator === 'object'\n      ? planned.narrator\n      : null;\n\n  if (planned && !plannedNarrator) {\n    repairs.push(`${sceneId}: narrator plan missing, calm defaults used.`);\n  }\n\n  const narrator = {\n    emotion: normalizeNarratorEmotion(plannedNarrator && plannedNarrator.emotion),\n    delivery: normalizeNarratorDelivery(plannedNarrator && plannedNarrator.delivery),\n    speed: normalizeSpeed(plannedNarrator && plannedNarrator.speed)\n  };\n\n  // dialogue\n  const sourceDialogue = Array.isArray(source.dialogue) ? source.dialogue : [];\n\n  const plannedDialogue =\n    planned && Array.isArray(planned.dialogue)\n      ? planned.dialogue.filter(line => line && typeof line === 'object')\n      : [];\n\n  if (plannedDialogue.length !== sourceDialogue.length) {\n    repairs.push(\n      `${sceneId}: planner returned ${plannedDialogue.length} dialogue lines but the story has ` +\n      `${sourceDialogue.length}. Plan aligned to the story.`\n    );\n  }\n\n  const used = new Set();\n\n  const dialogue = sourceDialogue.map((sourceLine, i) => {\n\n    const characterId = sourceLine && sourceLine.character_id;\n\n    if (!characterId) {\n      throw new Error(\n        `Emotion Validation: ${sceneId} dialogue ${i + 1} in the story has no character_id.`\n      );\n    }\n\n    // same position and same character first, otherwise the next unused line of that character\n    let index = -1;\n\n    if (\n      plannedDialogue[i] &&\n      !used.has(i) &&\n      plannedDialogue[i].character_id === characterId\n    ) {\n      index = i;\n    } else {\n      index = plannedDialogue.findIndex(\n        (line, j) => !used.has(j) && line.character_id === characterId\n      );\n    }\n\n    let plannedLine = null;\n\n    if (index !== -1) {\n      used.add(index);\n      plannedLine = plannedDialogue[index];\n    } else {\n      repairs.push(`${sceneId} line ${i + 1} (${characterId}): no planned emotion, calm used.`);\n    }\n\n    return {\n      character_id: characterId,\n      emotion: normalizeCharacterEmotion(plannedLine && plannedLine.emotion),\n      delivery: normalizeCharacterDelivery(plannedLine && plannedLine.delivery),\n      voice_id: voiceFor(characterId)\n    };\n  });\n\n  return {\n    scene_id: sceneId,\n    narrator,\n    dialogue\n  };\n});\n\n\n// ------------------------------------------------------------\n// FINAL SAFETY CHECK\n// ------------------------------------------------------------\n\nfor (let s = 0; s < normalizedScenes.length; s++) {\n\n  const scene = normalizedScenes[s];\n  const source = sourceScenes[s];\n  const sourceDialogue = Array.isArray(source.dialogue) ? source.dialogue : [];\n\n  if (!narratorEmotions.has(scene.narrator.emotion)) {\n    throw new Error(`Emotion Validation internal error: unsupported narrator emotion \"${scene.narrator.emotion}\".`);\n  }\n  if (!narratorDeliveries.has(scene.narrator.delivery)) {\n    throw new Error(`Emotion Validation internal error: unsupported narrator delivery \"${scene.narrator.delivery}\".`);\n  }\n  if (!speeds.has(scene.narrator.speed)) {\n    throw new Error(`Emotion Validation internal error: unsupported narrator speed \"${scene.narrator.speed}\".`);\n  }\n\n  if (scene.dialogue.length !== sourceDialogue.length) {\n    throw new Error(`Emotion Validation internal error: ${scene.scene_id} dialogue count differs from the story.`);\n  }\n\n  scene.dialogue.forEach((line, i) => {\n    if (line.character_id !== sourceDialogue[i].character_id) {\n      throw new Error(`Emotion Validation internal error: ${scene.scene_id} dialogue ${i + 1} character differs from the story.`);\n    }\n    if (!characterEmotions.has(line.emotion)) {\n      throw new Error(`Emotion Validation internal error: unsupported character emotion \"${line.emotion}\".`);\n    }\n    if (!characterDeliveries.has(line.delivery)) {\n      throw new Error(`Emotion Validation internal error: unsupported character delivery \"${line.delivery}\".`);\n    }\n  });\n}\n\n\n// ------------------------------------------------------------\n// RETURN\n// ------------------------------------------------------------\n\nreturn [\n  {\n    json: {\n\n      validation_status: repairs.length ? 'passed_with_repairs' : 'passed',\n\n      total_scenes: normalizedScenes.length,\n\n      scenes: normalizedScenes,\n\n      voice_map: Object.fromEntries(voiceByCharacter),\n\n      repairs,\n\n      validation: {\n        scene_count: normalizedScenes.length === sourceScenes.length,\n        dialogue_matches_story: true,\n        character_voices_stable: true,\n        emotions_normalized: true,\n        status: repairs.length ? 'passed_with_repairs' : 'passed'\n      }\n    }\n  }\n];"
}
```

### 46. Piper Voice Director

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Validate Emotion Plan [main 0 -> 0]
- **Configured output** Build Scene Audio Requests [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Validate Emotion Plan
- **Actual output** JSON keys character_id, clip_id, delivery, emotion, isArtificialRecoveredEventItem, length_scale, line_number, noise_scale, noise_w, scene_id, scene_number, sentence_silence, speaker, speed, text, voice, voice_id · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// PHASE 6 — PIPER VOICE DIRECTOR\n//\n// Purpose:\n// - Merge validated emotion plans with narration content\n// - Assign stable Piper voices to characters\n// - Apply child-friendly speech profiles\n// - Produce TTS-ready items\n//\n// Design:\n// - No character names are hardcoded\n// - No additional LLM call\n// - Character voice remains stable\n// - Emotion changes delivery parameters\n// - Speech is tuned for clear, child-friendly listening\n// ============================================================\n\n\n// ------------------------------------------------------------\n// READ EMOTION VALIDATION OUTPUT\n// ------------------------------------------------------------\n\nconst validated = $input.first().json;\n\nif (!validated || !Array.isArray(validated.scenes)) {\n  throw new Error(\n    'Piper Voice Director: expected validated scenes from Emotion Validation.'\n  );\n}\n\nconst validatedScenes = validated.scenes;\n\n\n// ------------------------------------------------------------\n// GET ORIGINAL NARRATION CONTENT\n// ------------------------------------------------------------\n\nconst narrationItems = $('Prepare Narration Input').all();\n\nif (!narrationItems || narrationItems.length === 0) {\n  throw new Error(\n    'Piper Voice Director: no narration content found from \"Prepare Narration Input\".'\n  );\n}\n\n\n// ------------------------------------------------------------\n// BUILD NARRATION MAP\n// ------------------------------------------------------------\n\nconst narrationByScene = new Map();\n\nfor (const item of narrationItems) {\n  const data = item.json;\n\n  if (!data || !data.scene_id) {\n    continue;\n  }\n\n  narrationByScene.set(data.scene_id, data);\n}\n\n\n// ------------------------------------------------------------\n// PIPER VOICE CONFIGURATION\n//\n// These are local Piper voices available in /voices.\n//\n// Voice assignment is dynamic.\n// Character names are NOT hardcoded.\n// ------------------------------------------------------------\n\nconst voiceConfig = {\n\n  available_voices: [\n\n    {\n      id: 'en_US-amy-medium',\n      gender: 'female',\n      style: 'young_friendly'\n    },\n\n    {\n      id: 'en_US-ryan-medium',\n      gender: 'male',\n      style: 'young_friendly'\n    },\n\n    {\n      id: 'en_US-hfc_female-medium',\n      gender: 'female',\n      style: 'warm'\n    },\n\n    {\n      id: 'en_US-lessac-medium',\n      gender: 'male',\n      style: 'clear'\n    },\n\n    {\n      id: 'en_GB-alan-medium',\n      gender: 'male',\n      style: 'calm'\n    }\n\n  ],\n\n\n  // ----------------------------------------------------------\n  // CHILD-FRIENDLY EMOTION PROFILES\n  //\n  // length_scale:\n  // higher = slower\n  // lower  = faster\n  //\n  // These values prioritize:\n  // - clear pronunciation\n  // - understandable pacing\n  // - natural emotion\n  // - child engagement\n  // ----------------------------------------------------------\n\n  emotions: {\n\n    calm: {\n      length_scale: 1.00,\n      noise_scale: 0.62,\n      noise_w: 0.76,\n      sentence_silence: 0.16\n    },\n\n    happy: {\n      length_scale: 0.95,\n      noise_scale: 0.68,\n      noise_w: 0.80,\n      sentence_silence: 0.11\n    },\n\n    excited: {\n      length_scale: 0.92,\n      noise_scale: 0.70,\n      noise_w: 0.82,\n      sentence_silence: 0.10\n    },\n\n    sad: {\n      length_scale: 1.08,\n      noise_scale: 0.55,\n      noise_w: 0.72,\n      sentence_silence: 0.25\n    },\n\n    surprised: {\n      length_scale: 0.94,\n      noise_scale: 0.72,\n      noise_w: 0.83,\n      sentence_silence: 0.10\n    },\n\n    worried: {\n      length_scale: 1.03,\n      noise_scale: 0.60,\n      noise_w: 0.75,\n      sentence_silence: 0.20\n    },\n\n    curious: {\n      length_scale: 0.97,\n      noise_scale: 0.66,\n      noise_w: 0.79,\n      sentence_silence: 0.13\n    },\n\n    joyful: {\n      length_scale: 0.94,\n      noise_scale: 0.70,\n      noise_w: 0.82,\n      sentence_silence: 0.10\n    },\n\n    warm: {\n      length_scale: 1.03,\n      noise_scale: 0.58,\n      noise_w: 0.74,\n      sentence_silence: 0.17\n    },\n\n    thoughtful: {\n      length_scale: 1.01,\n      noise_scale: 0.58,\n      noise_w: 0.73,\n      sentence_silence: 0.19\n    },\n\n    encouraging: {\n      length_scale: 0.97,\n      noise_scale: 0.67,\n      noise_w: 0.80,\n      sentence_silence: 0.12\n    },\n\n    wonder: {\n      length_scale: 0.98,\n      noise_scale: 0.69,\n      noise_w: 0.81,\n      sentence_silence: 0.13\n    },\n\n    proud: {\n      length_scale: 0.98,\n      noise_scale: 0.64,\n      noise_w: 0.77,\n      sentence_silence: 0.13\n    },\n\n    playful: {\n      length_scale: 0.94,\n      noise_scale: 0.71,\n      noise_w: 0.82,\n      sentence_silence: 0.10\n    },\n\n    confident: {\n      length_scale: 0.97,\n      noise_scale: 0.64,\n      noise_w: 0.77,\n      sentence_silence: 0.13\n    }\n\n  }\n\n};\n\n\n// ------------------------------------------------------------\n// VALIDATE VOICE POOL\n// ------------------------------------------------------------\n\nconst voicePool = voiceConfig.available_voices.map(\n  v => v.id\n);\n\nif (voicePool.length === 0) {\n  throw new Error(\n    'Piper Voice Director: no Piper voices configured.'\n  );\n}\n\n\n// ------------------------------------------------------------\n// NARRATOR VOICE\n//\n// Narrator remains consistent across the whole story.\n// ------------------------------------------------------------\n\nconst narratorVoice = 'en_US-lessac-medium';\n\n\n// ------------------------------------------------------------\n// CHARACTER VOICE ASSIGNMENT\n//\n// voice_id from the planner identifies the character.\n// Piper voice is assigned dynamically.\n//\n// Example:\n//\n// voice_lila -> en_US-amy-medium\n// voice_pip  -> en_US-ryan-medium\n//\n// Character names are never hardcoded.\n// ------------------------------------------------------------\n\nconst characterPiperVoices = new Map();\n\n// The character bible says who is a girl, a boy, a woman or a man (the description starts with that word).\n// A voice is chosen by gender, so a girl never gets a boy's voice, whoever speaks first.\nconst bibleList = (() => {\n  try { return $('Validation1').first().json.data.character_bible || []; } catch (e) { return []; }\n})();\n\nfunction genderOf(characterId) {\n  const c = bibleList.find((b) => String(b.character_id || '').toLowerCase() === String(characterId || '').toLowerCase());\n  if (!c) return null;\n  const head = String(c.description || '').toLowerCase().slice(0, 40);\n  if (/\\b(girl|woman|female)\\b/.test(head)) return 'female';\n  if (/\\b(boy|man|male)\\b/.test(head)) return 'male';\n  const all = [c.name, c.role, c.description, c.personality, c.visual_identity_summary].join(' ').toLowerCase();\n  const f = (all.match(/\\b(she|her|hers|girl|woman|mrs|ms|miss|mother|mom|sister|aunt|grandmother)\\b/g) || []).length;\n  const m = (all.match(/\\b(he|him|his|boy|man|mr|father|dad|brother|uncle|grandfather)\\b/g) || []).length;\n  return f > m ? 'female' : m > f ? 'male' : null;\n}\n\n// the narrator keeps its own voice; characters never share it\nconst characterVoices = {\n  female: voiceConfig.available_voices.filter((v) => v.gender === 'female' && v.id !== narratorVoice).map((v) => v.id),\n  male: voiceConfig.available_voices.filter((v) => v.gender === 'male' && v.id !== narratorVoice).map((v) => v.id),\n};\nconst everyCharacterVoice = voiceConfig.available_voices.filter((v) => v.id !== narratorVoice).map((v) => v.id);\nconst usedVoices = new Set();\nlet nextVoiceIndex = 0;\n\nfunction getCharacterVoice(\n  voiceId,\n  characterId\n) {\n\n  if (!voiceId) {\n    throw new Error(\n      `Piper Voice Director: ${characterId} is missing voice_id.`\n    );\n  }\n\n  if (characterPiperVoices.has(voiceId)) {\n    return characterPiperVoices.get(voiceId);\n  }\n\n  const gender = genderOf(characterId);\n  const pool = (gender && characterVoices[gender].length) ? characterVoices[gender] : everyCharacterVoice;\n  const voice = pool.find((v) => !usedVoices.has(v)) || pool[nextVoiceIndex % pool.length];\n\n  usedVoices.add(voice);\n  characterPiperVoices.set(\n    voiceId,\n    voice\n  );\n\n  nextVoiceIndex++;\n\n  return voice;\n}\n\n\n// ------------------------------------------------------------\n// EMOTION PROFILE\n// ------------------------------------------------------------\n\nfunction getEmotionProfile(emotion) {\n\n  if (\n    !emotion ||\n    typeof emotion !== 'string'\n  ) {\n    throw new Error(\n      'Piper Voice Director: missing emotion.'\n    );\n  }\n\n  const normalized =\n    emotion\n      .trim()\n      .toLowerCase();\n\n  const profile =\n    voiceConfig.emotions[normalized];\n\n  if (!profile) {\n    throw new Error(\n      `Piper Voice Director: no Piper profile exists for emotion \"${emotion}\".`\n    );\n  }\n\n  return {\n    emotion: normalized,\n    ...profile\n  };\n}\n\n\n// ------------------------------------------------------------\n// BUILD TTS OUTPUT\n// ------------------------------------------------------------\n\nconst output = [];\n\nlet globalLineNumber = 0;\n\n\nfor (\n  let sceneIndex = 0;\n  sceneIndex < validatedScenes.length;\n  sceneIndex++\n) {\n\n  const plannedScene =\n    validatedScenes[sceneIndex];\n\n  const sceneId =\n    plannedScene.scene_id;\n\n  if (!sceneId) {\n    throw new Error(\n      `Piper Voice Director: scene ${sceneIndex + 1} is missing scene_id.`\n    );\n  }\n\n\n  // ----------------------------------------------------------\n  // FIND ORIGINAL NARRATION\n  // ----------------------------------------------------------\n\n  const narrationScene =\n    narrationByScene.get(sceneId);\n\n  if (!narrationScene) {\n    throw new Error(\n      `Piper Voice Director: narration content not found for ${sceneId}.`\n    );\n  }\n\n\n  // ----------------------------------------------------------\n  // NARRATOR\n  // ----------------------------------------------------------\n\n  const narratorPlan =\n    plannedScene.narrator;\n\n  if (\n    !narratorPlan ||\n    typeof narratorPlan !== 'object'\n  ) {\n    throw new Error(\n      `Piper Voice Director: ${sceneId} narrator plan is missing.`\n    );\n  }\n\n\n  const narratorText =\n    narrationScene.narrator_story;\n\n  if (\n    typeof narratorText !== 'string' ||\n    !narratorText.trim()\n  ) {\n    throw new Error(\n      `Piper Voice Director: ${sceneId} narrator_story is missing.`\n    );\n  }\n\n\n  const narratorProfile =\n    getEmotionProfile(\n      narratorPlan.emotion\n    );\n\n\n  globalLineNumber++;\n\n\n  output.push({\n\n    json: {\n\n      clip_id:\n        `${sceneId}_narrator`,\n\n      scene_id:\n        sceneId,\n\n      scene_number:\n        narrationScene.scene_number ||\n        sceneIndex + 1,\n\n      line_number:\n        globalLineNumber,\n\n      speaker:\n        'narrator',\n\n      character_id:\n        null,\n\n      text:\n        narratorText.trim(),\n\n      emotion:\n        narratorProfile.emotion,\n\n      delivery:\n        narratorPlan.delivery ||\n        null,\n\n      speed:\n        narratorPlan.speed ||\n        null,\n\n      voice:\n        narratorVoice,\n\n      length_scale:\n        narratorProfile.length_scale,\n\n      noise_scale:\n        narratorProfile.noise_scale,\n\n      noise_w:\n        narratorProfile.noise_w,\n\n      sentence_silence:\n        narratorProfile.sentence_silence\n\n    }\n\n  });\n\n\n  // ----------------------------------------------------------\n  // CHARACTER DIALOGUE\n  // ----------------------------------------------------------\n\n  const plannedDialogue =\n    Array.isArray(plannedScene.dialogue)\n      ? plannedScene.dialogue\n      : [];\n\n\n  const narrationDialogue =\n    Array.isArray(narrationScene.dialogue)\n      ? narrationScene.dialogue\n      : [];\n\n\n  if (\n    plannedDialogue.length !==\n    narrationDialogue.length\n  ) {\n\n    throw new Error(\n\n      `Piper Voice Director: ${sceneId} dialogue count mismatch. ` +\n\n      `Emotion plan has ${plannedDialogue.length}, ` +\n\n      `narration content has ${narrationDialogue.length}.`\n\n    );\n\n  }\n\n\n  for (\n    let dialogueIndex = 0;\n    dialogueIndex < plannedDialogue.length;\n    dialogueIndex++\n  ) {\n\n    const plannedLine =\n      plannedDialogue[dialogueIndex];\n\n    const narrationLine =\n      narrationDialogue[dialogueIndex];\n\n\n    const characterId =\n      plannedLine.character_id;\n\n\n    if (!characterId) {\n\n      throw new Error(\n\n        `Piper Voice Director: ${sceneId} dialogue ${dialogueIndex + 1} is missing character_id.`\n\n      );\n\n    }\n\n\n    if (\n      !narrationLine ||\n      typeof narrationLine.text !== 'string' ||\n      !narrationLine.text.trim()\n    ) {\n\n      throw new Error(\n\n        `Piper Voice Director: ${sceneId}/${characterId} dialogue text is missing.`\n\n      );\n\n    }\n\n\n    if (\n      narrationLine.character_id !==\n      characterId\n    ) {\n\n      throw new Error(\n\n        `Piper Voice Director: ${sceneId} dialogue ${dialogueIndex + 1} character mismatch.`\n\n      );\n\n    }\n\n\n    const profile =\n      getEmotionProfile(\n        plannedLine.emotion\n      );\n\n\n    const voice =\n      getCharacterVoice(\n        plannedLine.voice_id,\n        characterId\n      );\n\n\n    globalLineNumber++;\n\n\n    output.push({\n\n      json: {\n\n        clip_id:\n          `${sceneId}_${characterId}_${dialogueIndex + 1}`,\n\n        scene_id:\n          sceneId,\n\n        scene_number:\n          narrationScene.scene_number ||\n          sceneIndex + 1,\n\n        line_number:\n          globalLineNumber,\n\n        speaker:\n          characterId,\n\n        character_id:\n          characterId,\n\n        text:\n          narrationLine.text.trim(),\n\n        emotion:\n          profile.emotion,\n\n        delivery:\n          plannedLine.delivery ||\n          null,\n\n        speed:\n          null,\n\n        voice:\n          voice,\n\n        voice_id:\n          plannedLine.voice_id,\n\n        length_scale:\n          profile.length_scale,\n\n        noise_scale:\n          profile.noise_scale,\n\n        noise_w:\n          profile.noise_w,\n\n        sentence_silence:\n          profile.sentence_silence\n\n      }\n\n    });\n\n  }\n\n}\n\n\n// ------------------------------------------------------------\n// FINAL SAFETY CHECK\n// ------------------------------------------------------------\n\nif (output.length === 0) {\n\n  throw new Error(\n    'Piper Voice Director: no TTS lines were generated.'\n  );\n\n}\n\n\n// ------------------------------------------------------------\n// RETURN\n// ------------------------------------------------------------\n\nreturn output;"
}
```

### 47. Build Scene Audio Requests

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Piper Voice Director [main 0 -> 0]
- **Configured output** Piper Scene TTS [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Piper Voice Director
- **Actual output** JSON keys isArtificialRecoveredEventItem, scene_id, scene_number, segment_count, segment_info, segments, status · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// BUILD SCENE AUDIO REQUESTS  (kid-friendly voice version)\n// Groups the Piper Voice Director lines per scene, exactly like before, and now also:\n//   - slows every voice down a little (Piper: a BIGGER length_scale = SLOWER speech)\n//   - keeps the voice lively but not wild (noise values are kept in a safe range)\n//   - adds a small pause after every sentence (narrator pauses a bit longer)\n//   - cleans the text so Piper reads it smoothly (fancy dashes / quotes, missing full stop)\n// ============================================================\n\n// ===== SETTINGS (change these numbers to taste) =====\nconst SLOWDOWN_NARRATOR  = 0.16;   // added to the narrator's length_scale   (bigger = slower)\nconst SLOWDOWN_CHARACTER = 0.12;   // added to a character's length_scale\nconst MIN_LENGTH_SCALE   = 1.05;   // never faster than this  (1.0 = Piper's normal speed)\nconst MAX_LENGTH_SCALE   = 1.30;   // never slower than this\nconst NOISE_SCALE_RANGE  = [0.60, 0.80];   // voice liveliness: lower = flatter, higher = more varied\nconst NOISE_W_RANGE      = [0.70, 0.90];   // rhythm variation\nconst SILENCE_NARRATOR   = 0.35;   // pause (seconds) after each sentence for the narrator\nconst SILENCE_CHARACTER  = 0.25;   // pause (seconds) after each sentence for characters\nconst SEND_SENTENCE_SILENCE = true; // if Piper Scene TTS ever gives an error about this field, set to false\n// small extra change per feeling (added to length_scale): lively feelings a bit quicker, calm feelings a bit slower\nconst FEELING_TWEAK = {\n  excited: -0.03, joyful: -0.03, happy: -0.02, surprised: -0.02, energetic: -0.03,\n  curious: 0, proud: 0, confident: 0, encouraging: 0, thoughtful: 0.02, storytelling: 0.02,\n  warm: 0.03, warm_explanation: 0.03, calm: 0.04, gentle: 0.04, sad: 0.06\n};\n// =====================\n\nconst clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));\nconst num = (v, dflt) => (v !== undefined && v !== null && Number.isFinite(Number(v))) ? Number(v) : dflt;\n\n// text that Piper reads smoothly\nfunction cleanForSpeech(t) {\n  let s = String(t)\n    .replace(/[‘’]/g, \"'\").replace(/[“”]/g, '\"')\n    .replace(/[‐‑]/g, '-')              // fancy hyphens (sky‑blue) -> normal hyphen\n    .replace(/\\s*[–—]\\s*/g, ', ')       // dashes -> a small pause\n    .replace(/…/g, '...')\n    .replace(/\\s+/g, ' ').trim();\n  if (s && !/[.!?][\"')\\]]?$/.test(s)) s += '.';   // every line ends with punctuation, so Piper stops cleanly\n  return s;\n}\n\nconst items = $input.all();\n\nif (!items.length) {\n  throw new Error('Build Scene Audio Requests received no items.');\n}\n\n// Group Voice Director output by scene.\nconst scenes = new Map();\n\nfor (const item of items) {\n  const data = item.json || {};\n\n  const sceneId = String(data.scene_id || '').trim();\n\n  if (!sceneId) {\n    throw new Error(\n      `Missing scene_id for clip: ${data.clip_id || 'unknown'}`\n    );\n  }\n\n  if (!data.text || !String(data.text).trim()) {\n    throw new Error(\n      `Missing text for clip: ${data.clip_id || 'unknown'}`\n    );\n  }\n\n  if (!data.voice) {\n    throw new Error(\n      `Missing voice for clip: ${data.clip_id || 'unknown'}`\n    );\n  }\n\n  if (!scenes.has(sceneId)) {\n    scenes.set(sceneId, []);\n  }\n\n  const isNarrator = String(data.speaker || '').toLowerCase() === 'narrator' || !data.character_id;\n  const feeling = String(data.delivery || data.emotion || '').toLowerCase();\n  const tweak = FEELING_TWEAK[String(data.emotion || '').toLowerCase()] ?? FEELING_TWEAK[feeling] ?? 0;\n\n  const baseLength = num(data.length_scale, 1.0);\n  const length_scale = +clamp(baseLength + (isNarrator ? SLOWDOWN_NARRATOR : SLOWDOWN_CHARACTER) + tweak, MIN_LENGTH_SCALE, MAX_LENGTH_SCALE).toFixed(3);\n  const noise_scale = +clamp(num(data.noise_scale, 0.667), NOISE_SCALE_RANGE[0], NOISE_SCALE_RANGE[1]).toFixed(3);\n  const noise_w = +clamp(num(data.noise_w, 0.8), NOISE_W_RANGE[0], NOISE_W_RANGE[1]).toFixed(3);\n  const silenceWanted = isNarrator ? SILENCE_NARRATOR : SILENCE_CHARACTER;\n  const sentence_silence = +Math.max(num(data.sentence_silence, 0), silenceWanted).toFixed(2);\n\n  scenes.get(sceneId).push({\n    text: cleanForSpeech(data.text),\n    voice: String(data.voice),\n\n    length_scale,\n    noise_scale,\n    noise_w,\n    sentence_silence,\n\n    // Keep these internally for debugging/tracing.\n    clip_id: data.clip_id || null,\n    speaker: data.speaker || null,\n    character_id: data.character_id || null,\n    emotion: data.emotion || null,\n    delivery: data.delivery || null,\n    speed: data.speed || null,\n    original_length_scale: data.length_scale !== undefined ? Number(data.length_scale) : null\n  });\n}\n\n// Convert grouped scenes into n8n items.\nconst output = [];\n\nfor (const [sceneId, segments] of scenes) {\n\n  // Keep original Voice Director order.\n  // Narrator/character ordering is therefore preserved.\n\n  const sceneNumber = items.find(\n    item => String(item.json?.scene_id || '').trim() === sceneId\n  )?.json?.scene_number;\n\n  output.push({\n    json: {\n      scene_id: sceneId,\n      scene_number:\n        sceneNumber !== undefined\n          ? Number(sceneNumber)\n          : null,\n\n      segment_count: segments.length,\n\n      segments: segments.map(segment => {\n        const s = {\n          text: segment.text,\n          voice: segment.voice,\n          length_scale: segment.length_scale,\n          noise_scale: segment.noise_scale,\n          noise_w: segment.noise_w\n        };\n        if (SEND_SENTENCE_SILENCE) s.sentence_silence = segment.sentence_silence;\n        return s;\n      }),\n\n      // Debug information\n      segment_info: segments.map(segment => ({\n        clip_id: segment.clip_id,\n        speaker: segment.speaker,\n        character_id: segment.character_id,\n        emotion: segment.emotion,\n        delivery: segment.delivery,\n        speed: segment.speed,\n        voice: segment.voice,\n        original_length_scale: segment.original_length_scale,\n        length_scale: segment.length_scale\n      })),\n\n      status: 'ready_for_scene_tts'\n    }\n  });\n}\n\n// Sort scenes numerically when possible.\noutput.sort((a, b) => {\n  const aNum = a.json.scene_number ?? 999999;\n  const bNum = b.json.scene_number ?? 999999;\n\n  return aNum - bNum;\n});\n\nreturn output;"
}
```

### 48. Piper Scene TTS

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "disabled": true}`
- **Configured input** Build Scene Audio Requests [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Scene Audio Requests
- **Actual output** JSON keys isArtificialRecoveredEventItem, scene_id, scene_number, segment_count, segment_info, segments, status · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "http://piper:5000/synthesize_scene",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": []
  },
  "sendBody": true,
  "contentType": "raw",
  "rawContentType": "application/json",
  "body": "={{ JSON.stringify({ segments: $json.segments }) }}",
  "options": {
    "response": {
      "response": {
        "responseFormat": "file",
        "outputPropertyName": "audio"
      }
    }
  }
}
```

### 49. Merge Images + Narration

- **Type and execution settings** `n8n-nodes-base.merge` · `{"typeVersion": 3.2}`
- **Configured input** Verify All Scenes Generated [main 0 -> 0], Final Report [main 0 -> 1]
- **Configured output** SS Progress: comic started [main 0 -> 0], Build Comic Planner Request [main 0 -> 0]
- **Expected input** Streams from populated input slots
- **Expected output** Combined or appended items according to merge mode.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Final Report, Verify All Scenes Generated
- **Actual output** JSON keys _any_pending, _any_retry, _attempt, _check_note, _loops, _problems, _status, _wait_seconds, characters, complete, decision_evidence_visible, educational_concept, expected, failed_scene_ids, location, scene_count, scene_id, scene_number, storytelling, title · binary image · executions 1295, 1299, 1310
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{}
```

### 50. Comic Panel Planner

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "onError": "continueErrorOutput"}`
- **Configured input** Track Groq request - comic planner [main 0 -> 0]
- **Configured output** Groq Recovery - comic planner [main 0 -> 0], Groq Recovery - comic planner [main 1 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Comic Planner Request, Track Groq request - comic planner
- **Actual output** JSON keys body, choices, created, headers, id, model, object, service_tier, statusCode, statusMessage, system_fingerprint, usage, usage_breakdown, x_groq · binary none recorded · executions 1295, 1299, 1310
- **Finding** 1295 hit token-per-minute throttling. The HTTP response flows to bounded retry and panel validation. A full provider quota can still prevent a valid plan.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "https://api.groq.com/openai/v1/chat/completions",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth",
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={{ $json.body }}",
  "options": {
    "batching": {
      "batch": {
        "batchSize": 1,
        "batchInterval": 3000
      }
    },
    "timeout": 60000,
    "response": {
      "response": {
        "fullResponse": true,
        "neverError": true,
        "responseFormat": "json"
      }
    }
  }
}
```

### 51. Build Comic Planner Request

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Merge Images + Narration [main 0 -> 0], Wait2 [main 0 -> 0]
- **Configured output** Track Groq request - comic planner [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Merge Images + Narration, Wait2
- **Actual output** JSON keys attempt, body, mode, scene_contexts · binary none recorded · executions 1295, 1299, 1310
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// PHASE 6 — BUILD COMIC PLANNER REQUEST\n// First run: builds the initial planning request.\n// Retry: builds a repair request from Panel JSON Validation's last output.\n//   - if the previous answer was unusable (invalid / cut-off / empty JSON) or badly wrong, the planner is given the WHOLE story again\n//     and rebuilds the comic (\"json_rebuild\"); it is never asked to \"patch\" an empty answer.\n//   - if the previous answer was good except a few problems, it is patched (\"json_retry\"), with the allowed character ids listed.\n// QA repair: when \"Story QA Check\" found wrong facts, unanswered questions or repeated lines, the planner gets the current comic\n//   + the problem list and rewrites ONLY the captions / dialogue.\n// ============================================================\n\n// ===== SETTINGS =====\nconst MAX_OUT_TOKENS = 7000;   // was 4500: a 6-scene comic (18 panels) plus the model's thinking did not always fit, so the JSON was cut off.\n                               // If Groq answers \"request too large\" or a rate-limit error, lower this to 6000.\n// =====================\n\nconst characterBible = $('Validation1').first().json.data.character_bible;\nconst scenes = $('Validation2').first().json.data.scenes;\nconst narrationReport = $('Final Report').first().json;\n\nif (!Array.isArray(characterBible) || characterBible.length === 0) {\n  throw new Error('Comic Planner Input: character_bible is missing or empty.');\n}\nif (!Array.isArray(scenes) || scenes.length === 0) {\n  throw new Error('Comic Planner Input: scenes is missing or empty.');\n}\nif (!narrationReport || !Array.isArray(narrationReport.storytelling)) {\n  throw new Error('Comic Planner Input: Final Report storytelling is missing.');\n}\nif (!narrationReport.complete) {\n  throw new Error('Comic Planner Input: Final Report reports incomplete narration (complete=false).');\n}\n\nconst narrationByScene = {};\nnarrationReport.storytelling.forEach(s => { narrationByScene[s.scene_id] = s; });\n\nconst sceneContexts = [...scenes]\n  .sort((a, b) => (a.scene_number || 0) - (b.scene_number || 0))\n  .map(scene => {\n    const narration = narrationByScene[scene.scene_id];\n    if (!narration) throw new Error(`Comic Planner Input: no narration found for ${scene.scene_id}.`);\n    return {\n      scene_id: scene.scene_id, scene_number: scene.scene_number, title: scene.title,\n      location: scene.location, characters: scene.characters || [],\n      story_action: scene.story_action, learning_objective: scene.learning_objective,\n      educational_concept: scene.educational_concept, visual_description: scene.visual_description,\n      continuity: scene.continuity || {}, narrator_story: narration.narrator_story,\n      dialogue: narration.dialogue || [], visible_text: narration.visible_text || null,\n      learning_point: narration.learning_point, learning_mode: narration.learning_mode\n    };\n  });\n\nconst characterSummaries = characterBible.map(c => ({\n  character_id: c.character_id, name: c.name, visual_identity_summary: c.visual_identity_summary\n}));\n\nconst totalScenes = sceneContexts.length;\n\n// the exact ids the planner may use (this is what the validator checks)\nconst allowedIds = sceneContexts.map(s => `${s.scene_id}: characters = [${(s.characters || []).join(', ')}]`).join('\\n');\n\n// ------------------------------------------------------------\n// Detect whether this is a retry\n// ------------------------------------------------------------\nlet priorValidationRuns = [];\ntry {\n  priorValidationRuns = $('Panel JSON Validation').all().map(i => i.json);\n} catch (e) {\n  priorValidationRuns = [];\n}\n\nconst lastValidation = priorValidationRuns.length\n  ? priorValidationRuns[priorValidationRuns.length - 1]\n  : null;\n\nconst isRetry = !!lastValidation && lastValidation.outcome === 'retry';\nconst attempt = isRetry ? lastValidation.attempt : 1;\n\n// Was the previous answer usable? (invalid / cut-off JSON gives empty lists; a badly wrong story gives many issues)\nconst hasPrev = isRetry\n  && Array.isArray(lastValidation.previous_panels) && lastValidation.previous_panels.length > 0\n  && Array.isArray(lastValidation.previous_pages) && lastValidation.previous_pages.length > 0;\nconst issueCount = isRetry && Array.isArray(lastValidation.issues) ? lastValidation.issues.length : 0;\nconst widespread = issueCount >= Math.max(6, totalScenes);\nconst isRebuild = isRetry && (!hasPrev || widespread);\n\n// ------------------------------------------------------------\n// Did \"Story QA Check\" send the story back for fixing?\n// (a JSON retry always has priority over a story-QA repair)\n// ------------------------------------------------------------\nlet qaReport = null;\ntry {\n  const qaRuns = $('Story QA Check').all();\n  const lastQa = qaRuns.length ? qaRuns[qaRuns.length - 1].json?._story_qa : null;\n  if (lastQa && lastQa.ok === false && Array.isArray(lastQa.problems) && lastQa.problems.length) qaReport = lastQa;\n} catch (e) {\n  qaReport = null;   // first run: the QA node has not run yet\n}\nconst isQaRepair = !isRetry && !!qaReport && !!lastValidation\n  && Array.isArray(lastValidation.panels) && lastValidation.panels.length > 0\n  && Array.isArray(lastValidation.pages) && lastValidation.pages.length > 0;\n\nconst schemaBlock = `\n{\n  \"pages\": [\n    { \"page_number\": 1, \"page_title\": \"string\", \"scene_ids\": [\"string\"], \"panel_ids\": [\"string\"], \"panel_count\": 0 }\n  ],\n  \"panels\": [\n    {\n      \"panel_id\": \"string\", \"page_number\": 1, \"scene_id\": \"string\", \"panel_number\": 1,\n      \"panel_type\": \"establishing|character_intro|character_action|character_reaction|close_up|object_detail|learning_concept|cause_effect|dialogue|explanation|reflection|transition|conclusion\",\n      \"purpose\": \"string\",\n      \"crop_strategy\": \"full_wide|left_half|right_half|top_half|bottom_half|center_zoom|character_focus\",\n      \"visual_focus\": \"string\", \"characters\": [\"string\"], \"action\": \"string\",\n      \"dialogue\": [{ \"character_id\": \"string\", \"text\": \"string\" }],\n      \"speaker_side\": \"left|center|right|null\",\n      \"head_y\": 0.5,\n      \"visible_caption\": \"string or null\", \"learning_point\": \"string or null\",\n      \"text_density\": \"none|low|medium\", \"requires_new_visual\": false\n    }\n  ]\n}`;\n\nconst baseRules = `\nCRITICAL RULES:\n- Do NOT invent new story events or new characters.\n- Use ONLY the character_ids provided in each scene.\n- Every panel reuses the EXISTING scene image for its scene_id.\n- EVERY page has EXACTLY 3 panels (panel_count = 3): the 1st panel of a page is shown LARGE, the 2nd and 3rd are shown small. So the 1st panel of each page must be its most important moment.\n- Total panels = ${totalScenes * 3} (3 per scene on average, never fewer than 2 per scene), always a multiple of 3, with ${totalScenes} pages.\n- Each panel must have a distinct storytelling purpose and show a DIFFERENT moment: never two panels with the same action, the same caption or the same line of dialogue.\n- Inside one scene, use DIFFERENT crop_strategy values for its panels (for example one wide shot, one medium shot, one close-up). Never repeat the same crop twice in a scene.\n- panel_type and crop_strategy are TWO SEPARATE ENUMS with different allowed values — do not mix them up.\n- requires_new_visual must be false unless truly unavoidable.\n- Keep the JSON short so it is complete: purpose, visual_focus and action are at most 6 words each. Add no other fields.\n\nTEXT QUALITY RULES (every story):\n1. Answer every question a character asks (same scene or later) in simple, correct words. The last pages must state the story's main answer.\n2. Never repeat the same fact on two pages.\n3. Every caption and dialogue line must be true. If the locked scene text is wrong or contradicts itself, write the true version instead (same events).\n\nCOMIC TEXT RULES (children aged 7-11, text must be easy to read):\n- Always call a character EXACTLY by the name in the CHARACTER BIBLE, in captions and in dialogue. Never invent nicknames or other names.\n- visible_caption = ONE short narrator sentence (max 10 words) that describes what is happening in THIS panel. Third person, present tense, written in the form \"<character name> <does the action shown in this panel>.\" Use null if the panel needs no caption. A caption describes what is SEEN (the action, the place, a feeling) and never repeats what a speech bubble says: when a panel has dialogue, do not use speaking words such as says, asks, replies, answers, tells, thanks in its caption.\n- dialogue = the EXACT words one character says out loud. Use 0 or 1 line per panel (one speech bubble per panel), maximum 8 words, simple words.\n- Take the dialogue from the scene's given dialogue whenever possible. Shorten it to 8 words or fewer, keeping the meaning. If the scene has no suitable dialogue, you may write one short, simple line that fits the character and the panel's action.\n- Never write actions or sounds as dialogue (not \"Waves hello.\" or \"Chirps excitedly.\"). Actions belong in visible_caption.\n- visible_caption and dialogue must NEVER be the same sentence and must not repeat each other.\n- A caption must never be a moral, lesson, rule or proverb (for example \"Honesty builds trust.\" or \"Truth makes friends happy.\"). Captions only tell what the characters do or feel in THIS panel. Only the very last panel of the last page may state the lesson, in one simple sentence.\n- The speaking character must be visible in that panel (listed in \"characters\").\n- Every page needs at least 2 panels with a dialogue line.\n- All 3 panels of a scene are crops of ONE picture, so they show ONE moment and ONE feeling. Every caption and dialogue line must match the faces and actions described in that scene's visual_description. Never write a feeling or an action (for example frowns, cries, laughs, waves) that the picture does not show.\n- The dialogue must carry the story: a line from the scene's incident or from the characters' choice is worth more than a general line. Prefer the exact words that matter for the learning point.\n- speaker_side = where the speaking character stands in the CROPPED panel picture: \"left\", \"center\" or \"right\". Use null if there is no dialogue.\n- head_y = how far down the panel the speaker's head is, from 0 (top) to 1 (bottom). Use about 0.45 for wide shots and about 0.55 for close-ups.\nReturn ONLY valid JSON matching this exact structure, no markdown, no explanation:\n${schemaBlock}\n`;\n\n// the whole story, used by the first run and by every rebuild\nconst storyBlock = `\nCHARACTER BIBLE:\n${JSON.stringify(characterSummaries)}\n\nCOMPLETE LOCKED STORY (scenes + narration, in order):\n${JSON.stringify(sceneContexts)}\n`;\n\nlet system, user, mode;\n\nif (isRebuild) {\n  mode = 'json_rebuild';\n  system = `You are the Comic Panel Planner for an educational children's comic book.\\nYou receive a complete, locked story (scenes, narration, character bible) and must design how it becomes a comic: pages and panels.\\n${baseRules}`;\n  user = `\nYOUR PREVIOUS ANSWER COULD NOT BE USED (${lastValidation.error || 'problem'}). It may have been cut off, empty, or not about this story.\nCreate the complete comic again, from the story below. Use ONLY these scene_ids and character_ids:\n${allowedIds}\n\nWhat went wrong last time: ${lastValidation.repair_note || 'invalid JSON'}\n${storyBlock}\nDesign the comic now: decide pages and panels for all ${totalScenes} scenes. Keep every text short so the JSON is complete.\n`;\n} else if (isRetry) {\n  mode = 'json_retry';\n  system = `You are the Comic Panel Planner for an educational children's comic book.\\nYou previously produced a JSON design that had some validation problems.\\nYour job now is to return the COMPLETE corrected JSON, fixing ONLY the listed problems and leaving everything else identical.\\n${baseRules}`;\n  user = `\nALLOWED scene_ids and character_ids (use ONLY these):\n${allowedIds}\n\nPREVIOUS JSON (to patch):\n${JSON.stringify({ pages: lastValidation.previous_pages, panels: lastValidation.previous_panels })}\n\nPROBLEMS TO FIX:\n${lastValidation.repair_note}\n\nReturn the complete corrected JSON now.\n`;\n} else if (isQaRepair) {\n  mode = 'qa_repair';\n  system = `You are the Comic Panel Planner for an educational children's comic book.\\nA reviewer checked the TEXT of your comic and found story problems.\\nReturn the COMPLETE corrected JSON. Fix the listed problems by rewriting visible_caption and dialogue text only (and page_title if needed). Keep every panel_id, page_number, scene_id, panel_number, panel_type, crop_strategy, characters, speaker_side, head_y and the same number of panels and pages. Use each scene's narrator_story to find the correct facts.\\n${baseRules}`;\n  user = `\nCOMPLETE LOCKED STORY (use it for the correct facts):\n${JSON.stringify(sceneContexts)}\n\nCURRENT COMIC JSON (to correct):\n${JSON.stringify({ pages: lastValidation.pages, panels: lastValidation.panels })}\n\nPROBLEMS FOUND BY THE REVIEWER (fix every one):\n- ${qaReport.problems.join('\\n- ')}\n\nReturn the complete corrected JSON now.\n`;\n} else {\n  mode = 'first_run';\n  system = `You are the Comic Panel Planner for an educational children's comic book.\\nYou receive a complete, locked story (scenes, narration, character bible) and must design how it becomes a comic: pages and panels.\\n${baseRules}`;\n  user = `\n${storyBlock}\nDesign the comic now: decide pages and panels for all ${totalScenes} scenes.\n`;\n}\n\nreturn [\n  {\n    json: {\n      scene_contexts: sceneContexts,\n      attempt,\n      mode,\n      body: {\n        model: 'openai/gpt-oss-120b',\n        temperature: (isRetry || isQaRepair) ? 0.3 : 0.4,\n        max_completion_tokens: MAX_OUT_TOKENS,\n        reasoning_effort: 'low',\n        messages: [\n          { role: 'system', content: system + '\\nUse object_detail, learning_concept or cause_effect for captions about a key prop, animal or change. Captions must match what is visibly shown in the source scene. A face reaction alone cannot illustrate a physical change. Include at least one caption-only learning or cause-effect panel for the decisive physical action and its visible outcome.' },\n          { role: 'user', content: user }\n        ]\n      }\n    }\n  }\n];"
}
```

### 52. Panel JSON Validation

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Retry Groq - comic planner? [main 1 -> 0]
- **Configured output** Story QA Check [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Comic Panel Planner
- **Actual output** JSON keys attempt, auto_fixes, error, issues, outcome, pages, panels, previous_pages, previous_panels, repair_note, scene_contexts, waitSeconds · binary none recorded · executions 1295, 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// PHASE 6 — PANEL JSON VALIDATION\n// ============================================================\n\nconst prev = $('Build Comic Planner Request').last().json;\nconst r = $input.first().json;\n\nconst sceneContexts = prev.scene_contexts;\nconst attempt = Number.isFinite(Number(prev.attempt)) ? Number(prev.attempt) : 1;\n\nconst base = { scene_contexts: sceneContexts, attempt };\n\nconst retry = (error, note, issues, previousPages, previousPanels) => {\n  const nextAttempt = attempt + 1;\n  if (nextAttempt > 4) {\n    return { ...base, outcome: 'failed', error, issues };\n  }\n  return {\n    ...base,\n    outcome: 'retry',\n    attempt: nextAttempt,\n    waitSeconds: Math.min(60, 5 * Math.pow(2, Math.max(0, attempt - 1))),\n    repair_note: note,\n    issues,\n    previous_pages: previousPages,\n    previous_panels: previousPanels,\n    error\n  };\n};\n\nconst status = Number(r.statusCode || 200);\nif ([401, 403, 404].includes(status)) {\n  return [{ json: { ...base, outcome: 'failed', error: 'HTTP ' + status + ' - check API key/model/endpoint.' } }];\n}\nif (status === 429 || status >= 500) {\n  return [{ json: retry('HTTP ' + status, 'Retry the same request.', []) }];\n}\nif (status >= 400) {\n  return [{ json: retry('HTTP ' + status, 'Return one valid JSON object only.', []) }];\n}\n\nlet text = r.choices?.[0]?.message?.content ?? r.body?.choices?.[0]?.message?.content ?? r.output ?? r.text ?? '';\nif (typeof text !== 'string') text = JSON.stringify(text);\ntext = text.replace(/```json/gi, '').replace(/```/g, '').trim();\n\nif (!text) {\n  return [{ json: retry('Empty model response.', 'Return one valid JSON object containing pages and panels.', []) }];\n}\n\nlet parsed;\ntry {\n  parsed = JSON.parse(text);\n} catch (e) {\n  try {\n    const start = text.indexOf('{');\n    const end = text.lastIndexOf('}') + 1;\n    if (start === -1 || end <= start) throw new Error('No JSON object found.');\n    parsed = JSON.parse(text.slice(start, end));\n  } catch (e2) {\n    return [{ json: retry('Invalid JSON.', 'Previous output was invalid JSON. Return exactly one valid JSON object with pages and panels arrays, no markdown.', []) }];\n  }\n}\n\nif (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pages) || !Array.isArray(parsed.panels)) {\n  return [{ json: retry('Invalid structure: pages/panels array missing.', 'Return exactly: {\"pages\":[...],\"panels\":[...]}.', []) }];\n}\n\n// Let the existing repair path handle malformed model output before reading nested fields.\nconst malformed = parsed.panels.some(p => !p || typeof p !== 'object' ||\n  (p.characters != null && !Array.isArray(p.characters)) ||\n  (Array.isArray(p.dialogue) && p.dialogue.some(d => !d || typeof d !== 'object')));\nif (malformed) {\n  return [{ json: retry('Invalid panel fields.', 'Return complete panels with character ID arrays and dialogue objects.', []) }];\n}\n// Page grouping is optional metadata. Valid panels are already appended in story order below.\nparsed.pages = parsed.pages.filter(pg => pg && Array.isArray(pg.panel_ids));\n\nconst VALID_PANEL_TYPES = ['establishing','character_intro','character_action','character_reaction','close_up','object_detail','learning_concept','cause_effect','dialogue','explanation','reflection','transition','conclusion'];\nconst VALID_CROP = ['full_wide','left_half','right_half','top_half','bottom_half','center_zoom','character_focus'];\nconst VALID_DENSITY = ['none','low','medium'];\nconst VALID_SIDES = ['left','center','right'];\n\nconst MAX_DIALOGUE_WORDS = 8;\nconst MAX_CAPTION_WORDS = 10;\n\nconst sceneMap = new Map(sceneContexts.map(s => [s.scene_id, s]));\nconst validSceneIds = new Set(sceneContexts.map(s => s.scene_id));\n\nconst PANELS_PER_PAGE = 3;   // every page = 1 large panel + 2 small panels\n\n// names of the characters (from the Character Bible) - used to catch a character being called by a wrong name\nlet knownNames = null;\ntry {\n  const bible = $('Validation1').first().json.data.character_bible || [];\n  knownNames = new Set();\n  const add = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).forEach((w) => knownNames.add(w));\n  bible.forEach((c) => { add(c.name); add(c.character_id); });\n  ['mr', 'mrs', 'ms', 'miss', 'dr', 'i'].forEach((w) => knownNames.add(w));\n  if (knownNames.size < 3) knownNames = null;\n} catch (e) { knownNames = null; }\nconst castNamesText = (() => { try { return ($('Validation1').first().json.data.character_bible || []).map((c) => c.name).join(', '); } catch (e) { return ''; } })();\nconst NOT_NAMES = new Set(('the a an it its they their he she his her then now soon later together suddenly finally next at in on with after before when while everyone both one two three each every this that there here back today once but and so as if all some many what why how who where yes no oh wow hmm okay ok thank thanks please look let come good great').split(' '));\n// capitalised words that look like a name but are not in the Character Bible\nfunction unknownNames(text, isCaption) {\n  if (!knownNames || !text) return [];\n  const found = [];\n  const tokens = String(text).split(/\\s+/);\n  tokens.forEach((tok, idx) => {\n    const m = tok.match(/^[(\"']*([A-Z][a-z]{2,})[)\"'.,!?;:]*$/);\n    if (!m) return;\n    const w = m[1].toLowerCase();\n    if (knownNames.has(w) || NOT_NAMES.has(w)) return;\n    const prev = idx > 0 ? tokens[idx - 1] : '';\n    const startsSentence = idx === 0 || /[.!?][\"')]*$/.test(prev);\n    if (startsSentence) return;   // a normal capital letter at the start of a sentence (\"Talking makes...\") is not a name\n    found.push(m[1]);\n  });\n  return found;\n}\nconst SPEECH_VERBS = /\\b(says?|said|asks?|asked|replies|replied|answers?|answered|tells?|told|thanks?|thanked|shouts?|whispers?|explains?|states?|speaks?|talks?)\\b/i;\n\nfunction wordCount(v) { return String(v || '').trim().split(/\\s+/).filter(Boolean).length; }\nfunction norm(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\\s+/g, ' ').trim(); }\n\nconst issues = [];\nconst seenPanelIds = new Set();\n\nfor (const p of parsed.panels) {\n  if (!p || typeof p !== 'object' || !p.panel_id) {\n    issues.push({ panel_id: p?.panel_id || '(unknown)', field: 'panel_id', problem: 'missing or invalid panel_id' });\n    continue;\n  }\n  if (seenPanelIds.has(p.panel_id)) {\n    issues.push({ panel_id: p.panel_id, field: 'panel_id', problem: 'duplicate panel_id' });\n    continue;\n  }\n  seenPanelIds.add(p.panel_id);\n\n  if (!validSceneIds.has(p.scene_id)) {\n    issues.push({ panel_id: p.panel_id, field: 'scene_id', problem: `unknown scene_id \"${p.scene_id}\"` });\n    continue;\n  }\n\n  if (!VALID_PANEL_TYPES.includes(p.panel_type)) {\n    issues.push({ panel_id: p.panel_id, field: 'panel_type', problem: `\"${p.panel_type}\" is not a valid panel_type` });\n  }\n  if (!VALID_CROP.includes(p.crop_strategy)) {\n    issues.push({ panel_id: p.panel_id, field: 'crop_strategy', problem: `\"${p.crop_strategy}\" is not a valid crop_strategy` });\n  }\n  if (!VALID_DENSITY.includes(p.text_density)) {\n    issues.push({ panel_id: p.panel_id, field: 'text_density', problem: `\"${p.text_density}\" is not a valid text_density` });\n  }\n\n  const scene = sceneMap.get(p.scene_id);\n  const allowedChars = scene.characters || [];\n  (p.characters || []).forEach(c => {\n    if (!allowedChars.includes(c)) {\n      issues.push({ panel_id: p.panel_id, field: 'characters', problem: `\"${c}\" is not a character in ${p.scene_id}` });\n    }\n  });\n\n  // ---------- COMIC TEXT CHECKS (dialogue bubble + caption) ----------\n  if (Array.isArray(p.dialogue)) {\n    if (p.dialogue.length > 1) {\n      issues.push({ panel_id: p.panel_id, field: 'dialogue', problem: 'more than 1 dialogue line (only one speech bubble per panel)' });\n    }\n    p.dialogue.forEach(d => {\n      if (wordCount(d.text) > MAX_DIALOGUE_WORDS) {\n        issues.push({ panel_id: p.panel_id, field: 'dialogue', problem: `a dialogue line exceeds ${MAX_DIALOGUE_WORDS} words` });\n      }\n      if (!allowedChars.includes(d.character_id)) {\n        issues.push({ panel_id: p.panel_id, field: 'dialogue', problem: `dialogue character_id \"${d.character_id}\" not in ${p.scene_id}` });\n      }\n      if (Array.isArray(p.characters) && p.characters.length > 0 && !p.characters.includes(d.character_id)) {\n        issues.push({ panel_id: p.panel_id, field: 'dialogue', problem: `speaker \"${d.character_id}\" must also be listed in this panel's characters` });\n      }\n    });\n  } else {\n    issues.push({ panel_id: p.panel_id, field: 'dialogue', problem: 'dialogue is not an array' });\n  }\n\n  if (p.visible_caption && wordCount(p.visible_caption) > MAX_CAPTION_WORDS) {\n    issues.push({ panel_id: p.panel_id, field: 'visible_caption', problem: `caption exceeds ${MAX_CAPTION_WORDS} words` });\n  }\n\n  // a character must always be called by the name in the Character Bible\n  const badNames = [...unknownNames(p.visible_caption, true), ...(Array.isArray(p.dialogue) ? p.dialogue.flatMap((d) => unknownNames(d && d.text, false)) : [])];\n  if (badNames.length && attempt < 4) {   // on the last attempt a wrong name is accepted, so that the workflow never fails because of it\n    issues.push({ panel_id: p.panel_id, field: 'names', problem: `uses the name \"${[...new Set(badNames)].join('\", \"')}\" which is not a character name. Use ONLY these names: ${castNamesText}` });\n  }\n\n  // Auto-fixes (no retry needed, saves API requests)\n  const hasDialogue = Array.isArray(p.dialogue) && p.dialogue.length > 0;\n  if (hasDialogue) {\n    if (!VALID_SIDES.includes(p.speaker_side)) p.speaker_side = 'center';\n    const hy = Number(p.head_y);\n    p.head_y = Number.isFinite(hy) && hy >= 0.2 && hy <= 0.8 ? hy : 0.5;\n    // never show the same sentence in the caption and in the bubble\n    if (p.visible_caption && norm(p.visible_caption) === norm(p.dialogue[0].text)) {\n      p.visible_caption = null;\n    }\n    // a caption that only tells what the bubble already says (\"Squeaky says he understands.\") is dropped\n    if (p.visible_caption && SPEECH_VERBS.test(p.visible_caption)) {\n      p.visible_caption = null;\n    }\n  } else {\n    p.speaker_side = null;\n    p.head_y = null;\n  }\n}\n\nconst coveredScenes = new Set(parsed.panels.map(p => p.scene_id));\nconst missingScenes = [...validSceneIds].filter(id => !coveredScenes.has(id));\nmissingScenes.forEach(id => {\n  issues.push({ panel_id: '(scene ' + id + ')', field: 'coverage', problem: `no panel covers scene_id \"${id}\"` });\n});\n\n// ============================================================\n// PANEL DENSITY CHECK — catches the \"LLM returned a thinner\n// JSON on retry instead of the full corrected one\" failure mode\n// ============================================================\nconst MIN_PANELS_PER_SCENE = 2;\nconst panelCountByScene = {};\nparsed.panels.forEach(p => {\n  panelCountByScene[p.scene_id] = (panelCountByScene[p.scene_id] || 0) + 1;\n});\n\nfor (const scene of sceneContexts) {\n  const count = panelCountByScene[scene.scene_id] || 0;\n  if (count < MIN_PANELS_PER_SCENE) {\n    issues.push({\n      panel_id: `(scene ${scene.scene_id})`,\n      field: 'panel_density',\n      problem: `scene_id \"${scene.scene_id}\" only has ${count} panel(s), needs at least ${MIN_PANELS_PER_SCENE}`\n    });\n  }\n}\n\nif (issues.length === 0) {\n  // ---------- AUTO-FIXES on a valid comic (no new AI call needed) ----------\n  const fixes = [];\n\n  // the panels in reading order (as the planner grouped them into pages)\n  const byId = new Map(parsed.panels.map((p) => [p.panel_id, p]));\n  const ordered = [];\n  const used = new Set();\n  [...parsed.pages].sort((a, b) => (Number(a.page_number) || 0) - (Number(b.page_number) || 0)).forEach((pg) => {\n    (pg.panel_ids || []).forEach((id) => { if (byId.has(id) && !used.has(id)) { used.add(id); ordered.push(byId.get(id)); } });\n  });\n  parsed.panels.forEach((p) => { if (!used.has(p.panel_id)) { used.add(p.panel_id); ordered.push(p); } });\n  const oldPageOf = new Map();\n  parsed.pages.forEach((pg) => (pg.panel_ids || []).forEach((id) => { if (!oldPageOf.has(id)) oldPageOf.set(id, pg); }));\n\n  // 1. the same line of dialogue must not appear twice in the comic: the later one is removed\n  const seenLines = new Set();\n  ordered.forEach((p) => {\n    const d = Array.isArray(p.dialogue) && p.dialogue[0] ? norm(p.dialogue[0].text) : '';\n    if (!d) return;\n    if (seenLines.has(d)) {\n      fixes.push(`${p.panel_id}: repeated dialogue line removed`);\n      p.dialogue = []; p.speaker_side = null; p.head_y = null;\n    } else seenLines.add(d);\n  });\n\n  // 2. panels of one scene must use different crops (otherwise they look like the same picture)\n  const CROP_ORDER = ['full_wide', 'center_zoom', 'character_focus', 'left_half', 'right_half', 'top_half', 'bottom_half'];\n  const cropsUsed = {};\n  ordered.forEach((p) => {\n    const set = (cropsUsed[p.scene_id] = cropsUsed[p.scene_id] || new Set());\n    if (set.has(p.crop_strategy)) {\n      const side = p.speaker_side === 'left' ? ['left_half', 'right_half'] : p.speaker_side === 'right' ? ['right_half', 'left_half'] : [];\n      const choice = [...side, ...CROP_ORDER].find((c) => !set.has(c));\n      if (choice) { fixes.push(`${p.panel_id}: crop ${p.crop_strategy} -> ${choice} (same crop used twice in a scene)`); p.crop_strategy = choice; }\n    }\n    set.add(p.crop_strategy);\n  });\n\n  // 3. the number of panels must fill whole pages (3 per page).\n  //    First the planner is asked to ADD the missing panel(s) (no story part is lost). Only on the very last attempt,\n  //    so that the workflow can never fail because of this, surplus panels are removed instead.\n  const countOf = (sid) => ordered.filter((q) => q.scene_id === sid).length;\n  if (ordered.length % PANELS_PER_PAGE !== 0 && attempt < 4) {\n    const add = PANELS_PER_PAGE - (ordered.length % PANELS_PER_PAGE);\n    const perScene = sceneContexts.map((sc) => `${sc.scene_id}=${countOf(sc.scene_id)}`).join(', ');\n    const note1 = `Your comic has ${ordered.length} panels, but every page must have exactly ${PANELS_PER_PAGE} panels (1 large + 2 small), so the total must be a multiple of ${PANELS_PER_PAGE}. ADD ${add} new panel${add > 1 ? 's' : ''} (each showing a different moment of the story, with its own caption or dialogue, never a copy of another panel) to the scene${add > 1 ? 's' : ''} with the fewest panels (panels now per scene: ${perScene}), then list ALL panels again so that every page has exactly ${PANELS_PER_PAGE} panels. Keep all existing panels.`;\n    const iss1 = [{ panel_id: '(comic)', field: 'panels_per_page', problem: note1 }];\n    return [{ json: retry('Validation issues: 1', note1, iss1, parsed.pages, ordered) }];\n  }\n  let guard = 0;\n  while (ordered.length % PANELS_PER_PAGE !== 0 && guard++ < 10) {\n    const removable = ordered\n      .map((p, i) => ({ p, i }))\n      .filter((o) => countOf(o.p.scene_id) > MIN_PANELS_PER_SCENE)\n      .sort((a, b) => {\n        const hasD = (o) => (Array.isArray(o.p.dialogue) && o.p.dialogue.length ? 1 : 0);\n        return (countOf(b.p.scene_id) - countOf(a.p.scene_id)) || (hasD(a) - hasD(b)) || (b.i - a.i);\n      });\n    if (!removable.length) break;\n    const victim = removable[0];\n    fixes.push(`${victim.p.panel_id}: removed (pages need exactly ${PANELS_PER_PAGE} panels)`);\n    ordered.splice(victim.i, 1);\n  }\n  if (ordered.length % PANELS_PER_PAGE !== 0) {\n    // last attempt and nothing can be removed (every scene has only 2 panels): keep the comic, the page layout copes with a shorter last page\n    fixes.push(`warning: ${ordered.length} panels, not a multiple of ${PANELS_PER_PAGE} (some page will have fewer panels)`);\n  }\n\n  // 4. rebuild the pages: exactly 3 panels each (the first one is the large panel)\n  const newPages = [];\n  for (let i = 0; i < ordered.length; i += PANELS_PER_PAGE) {\n    const group = ordered.slice(i, i + PANELS_PER_PAGE);\n    const pageNumber = newPages.length + 1;\n    const oldPg = oldPageOf.get(group[0].panel_id) || {};\n    group.forEach((p, k) => { p.page_number = pageNumber; p.panel_number = k + 1; });   // Crop Comic Panels orders panels by page_number, then panel_number\n    newPages.push({\n      page_number: pageNumber,\n      page_title: oldPg.page_title || `Page ${pageNumber}`,\n      scene_ids: [...new Set(group.map((p) => p.scene_id))],\n      panel_ids: group.map((p) => p.panel_id),\n      panel_count: group.length,\n    });\n  }\n  const pagesChanged = JSON.stringify(newPages.map((pg) => pg.panel_ids)) !== JSON.stringify(parsed.pages.map((pg) => pg.panel_ids || []));\n  if (pagesChanged) fixes.push('pages rebuilt: every page has exactly ' + PANELS_PER_PAGE + ' panels');\n\n  return [{\n    json: { ...base, outcome: 'ok', pages: newPages, panels: ordered, auto_fixes: fixes }\n  }];\n}\n\nconst note = 'Your previous JSON had these problems: ' +\n  issues.map(i => `[${i.panel_id}] ${i.field}: ${i.problem}`).join('; ') +\n  '. Return the COMPLETE corrected JSON again (all pages and all panels), changing ONLY what is necessary to fix these specific problems. Keep everything else identical.';\n\nreturn [{ json: retry('Validation issues: ' + issues.length, note, issues, parsed.pages, parsed.panels) }];"
}
```

### 53. If1

- **Type and execution settings** `n8n-nodes-base.if` · `{"typeVersion": 2.3}`
- **Configured input** Story QA Check [main 0 -> 0]
- **Configured output** Wait2 [main 0 -> 0], Build Scene Locator Requests [main 1 -> 0]
- **Expected input** Incoming item evaluated by configured conditions
- **Expected output** Original item on true or false output.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Story QA Check
- **Actual output** JSON keys _story_qa, attempt, auto_fixes, error, issues, outcome, pages, panels, previous_pages, previous_panels, repair_note, scene_contexts, waitSeconds · binary none recorded · executions 1295, 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "conditions": {
    "options": {
      "caseSensitive": true,
      "leftValue": "",
      "typeValidation": "strict",
      "version": 3
    },
    "conditions": [
      {
        "id": "dbbfd77f-8eb2-4dea-b8c0-fa5761bfd003",
        "leftValue": "={{ $json.outcome }}",
        "rightValue": "retry",
        "operator": {
          "type": "string",
          "operation": "equals",
          "name": "filter.operator.equals"
        }
      }
    ],
    "combinator": "and"
  },
  "options": {}
}
```

### 54. Wait2

- **Type and execution settings** `n8n-nodes-base.wait` · `{"typeVersion": 1.1}`
- **Configured input** If1 [main 0 -> 0]
- **Configured output** Build Comic Planner Request [main 0 -> 0]
- **Expected input** Current item stream plus configured duration
- **Expected output** Saved item stream resumes on the main port.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** If1
- **Actual output** JSON keys _story_qa, attempt, error, issues, outcome, previous_pages, previous_panels, repair_note, scene_contexts, waitSeconds · binary none recorded · executions 1295
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "amount": "={{ $json.waitSeconds }}"
}
```

### 55. Crop Comic Panels

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** All Scenes Done? [main 0 -> 0]
- **Configured output** Comic Page Layout [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** All Scenes Done?
- **Actual output** JSON keys characters, crop_source, crop_strategy, dialogue, edge_note, focus_character, head_y, heads_in_crop, learning_point, page_number, panel_id, panel_number, panel_type, scene_id, shot, slot_kind, speaker_side, text_density, visible_caption, vision_note · binary panel_image · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const sharp = require('sharp');\n\n// ============================================================\n// PHASE 6 — CROP COMIC PANELS (smart crops)\n// Every panel gets its own camera shot, cut from the existing scene picture\n// (no new AI image generation):\n//   wide   = the whole scene with its characters      (for the big panel)\n//   medium = the speaking character (+ a friend)      (small panels)\n//   close  = face and shoulders of one character      (small panels)\n// The crop always follows the character that speaks in that panel, so the\n// speaker is never cut out. If the vision step failed for a scene, the old\n// fixed crops are used as a backup, so the workflow never stops.\n// NEW: a \"head guard\" keeps every head that belongs in the panel fully inside the crop.\n// NEW: \"clean edges\" - no other character is left half-visible at the edge of a crop.\n// NEW: a close-up / medium shot only has to show ITS OWN character (so the 3 panels of a scene do not look the same).\n// ============================================================\n\n// ---------- the page layout this node must match (same numbers as Comic Page Layout) ----------\nconst INNER_W = 1520;   // 1600 - 2 * 40\nconst INNER_H = 2120;   // 2200 - 2 * 40\nconst GAP = 24;\nconst PANELS_PER_PAGE = 3;\n\nfunction pageSizes(total) {\n  if (total <= 0) return [];\n  const sizes = [];\n  let left = total;\n  while (left > 0) {\n    if (left === 4) { sizes.push(2, 2); left = 0; }\n    else if (left === 1 && sizes.length > 0) { sizes[sizes.length - 1] = 2; sizes.push(2); left = 0; }\n    else if (left >= PANELS_PER_PAGE) { sizes.push(PANELS_PER_PAGE); left -= PANELS_PER_PAGE; }\n    else { sizes.push(left); left = 0; }\n  }\n  return sizes;\n}\n\n// size of the slot a panel will get on its page\nfunction slotOf(pageSize, indexOnPage) {\n  if (pageSize === 1) return { w: INNER_W, h: INNER_H, kind: 'large' };\n  if (pageSize === 2) {\n    const topH = Math.floor((INNER_H - GAP) / 2);\n    return { w: INNER_W, h: indexOnPage === 0 ? topH : INNER_H - topH - GAP, kind: 'large' };\n  }\n  const topH = Math.floor(INNER_H * 0.56);\n  const bottomH = INNER_H - topH - GAP;\n  const bottomW = Math.floor((INNER_W - GAP) / 2);\n  if (indexOnPage === 0) return { w: INNER_W, h: topH, kind: 'large' };\n  return { w: indexOnPage === 1 ? bottomW : INNER_W - bottomW - GAP, h: bottomH, kind: 'small' };\n}\n\nconst clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));\nconst frac = (v) => { const n = Number(v); if (!Number.isFinite(n)) return NaN; return n <= 1 ? n : n / 1000; };\nconst MAX_PANEL_WIDTH = 1200;\nconst BUBBLE_ROOM = 260;   // room (in page pixels) kept free above the speaker's head for the speech bubble\n\n// ---------- input: planner result + vision answers ----------\nconst reqItems = $('Build Scene Locator Requests').all();\nconst respItems = $input.all();\nconst panels = reqItems[0]?.json?.panels;\nif (!Array.isArray(panels) || panels.length === 0) {\n  throw new Error('Crop Comic Panels: no panels found (Build Scene Locator Requests gave none).');\n}\n\nconst characterById = {};\nconst idByName = {};\ntry {\n  const bible = $('Validation1').first().json.data.character_bible || [];\n  bible.forEach((c) => {\n    characterById[c.character_id] = c;\n    idByName[String(c.name || '').toLowerCase().trim()] = c.character_id;\n  });\n} catch (e) { /* fine */ }\nconst canonId = (raw) => {\n  const s = String(raw || '').trim();\n  if (characterById[s]) return s;\n  const low = s.toLowerCase();\n  const byId = Object.keys(characterById).find((k) => k.toLowerCase() === low);\n  return byId || idByName[low] || s;\n};\n\nfunction parseVisionAnswer(resp) {\n  let text = resp?.choices?.[0]?.message?.content ?? resp?.body?.choices?.[0]?.message?.content ?? '';\n  if (typeof text !== 'string') text = JSON.stringify(text);\n  text = text.replace(/<think>[\\s\\S]*?<\\/think>/gi, '').replace(/```json/gi, '').replace(/```/g, '').trim();\n  const start = text.indexOf('{');\n  const end = text.lastIndexOf('}') + 1;\n  if (start === -1 || end <= start) return null;\n  try { return JSON.parse(text.slice(start, end)); } catch (e) { return null; }\n}\n\n// located[scene_id][character_id] = { head:{x,y,r}, body:{x0,y0,x1,y1} } (all as fractions of the picture)\nconst located = {};\nconst focusBoxes = {};     // focusBoxes[scene_id][panel_id] = box (fractions) for \"object\" panels\nconst visionFailed = [];   // scenes the vision step could not read (the old fixed crops are used for them)\nreqItems.forEach((rq, k) => {\n  const answer = parseVisionAnswer(respItems[k]?.json || {});\n  (rq.json.scene_ids || []).forEach((sid, n) => {\n    located[sid] = located[sid] || {};\n    focusBoxes[sid] = focusBoxes[sid] || {};\n    const entry = (answer?.images || []).find((z) => Number(z.image) === n + 1);\n    if (!entry || !Array.isArray(entry.characters) || entry.characters.length === 0) {\n      const why = respItems[k]?.json?._note || respItems[k]?.json?.error?.message || (answer ? 'no characters in the answer' : 'no readable answer');\n      visionFailed.push(`${sid} [${String(why).slice(0, 160)}]`);\n    }\n    (entry?.focus || []).forEach((f) => {\n      const x0 = frac(f?.box?.x0), y0 = frac(f?.box?.y0), x1 = frac(f?.box?.x1), y1 = frac(f?.box?.y1);\n      if ([x0, y0, x1, y1].every(Number.isFinite) && x1 > x0 && y1 > y0) {\n        const box = { x0: clamp(x0, 0, 1), y0: clamp(y0, 0, 1), x1: clamp(x1, 0, 1), y1: clamp(y1, 0, 1) };\n        const area = (box.x1 - box.x0) * (box.y1 - box.y0);\n        if (area >= 0.01 && area <= 0.85) focusBoxes[sid][String(f.panel)] = box;\n      }\n    });\n    const seenIds = new Set();\n    (entry?.characters || []).forEach((ch) => {\n      const hx = frac(ch.head?.x), hy = frac(ch.head?.y), hr = frac(ch.head?.r);\n      if (!Number.isFinite(hx) || !Number.isFinite(hy)) return;\n      const item = { head: { x: clamp(hx, 0, 1), y: clamp(hy, 0, 1), r: Number.isFinite(hr) ? clamp(hr, 0.04, 0.35) : 0.12 }, body: null };\n      const b = ch.body;\n      if (b) {\n        const x0 = frac(b.x0), y0 = frac(b.y0), x1 = frac(b.x1), y1 = frac(b.y1);\n        if ([x0, y0, x1, y1].every(Number.isFinite) && x1 > x0 && y1 > y0) {\n          item.body = { x0: clamp(x0, 0, 1), y0: clamp(y0, 0, 1), x1: clamp(x1, 0, 1), y1: clamp(y1, 0, 1) };\n        }\n      }\n      const cid = canonId(ch.id);\n      if (seenIds.has(cid)) return;          // the model listed the same character twice: keep the FIRST one (the main one), ignore repeats\n      seenIds.add(cid);\n      located[sid][cid] = item;\n    });\n  });\n});\n\n// ---------- scene pictures ----------\nconst sceneImages = new Map();\nfor (const item of $('Verify All Scenes Generated').all()) {\n  const sceneId = item.json?.scene_id;\n  if (sceneId && item.binary?.image?.data) sceneImages.set(sceneId, Buffer.from(item.binary.image.data, 'base64'));\n}\nconst sceneSize = {};\nasync function sizeOf(sid) {\n  if (!sceneSize[sid]) {\n    const m = await sharp(sceneImages.get(sid)).metadata();\n    sceneSize[sid] = { W: m.width, H: m.height };\n  }\n  return sceneSize[sid];\n}\n\n// ---------- geometry ----------\nfunction toPx(ch, W, H) {\n  const hx = ch.head.x * W, hy = ch.head.y * H, rv = ch.head.r * W;\n  let b = ch.body ? { x0: ch.body.x0 * W, y0: ch.body.y0 * H, x1: ch.body.x1 * W, y1: ch.body.y1 * H } : null;\n  // the vision model often draws the head too small: also derive the head size from the body box\n  let r = rv * 1.4;\n  if (b && b.x1 - b.x0 > 0 && b.y1 - b.y0 > 0) r = Math.max(rv, 0.45 * Math.min(b.x1 - b.x0, b.y1 - b.y0));\n  r = Math.min(r, 0.22 * W);\n  if (!b || b.x1 - b.x0 < r || b.y1 - b.y0 < r) b = { x0: hx - 1.6 * r, y0: hy - r, x1: hx + 1.6 * r, y1: hy + 5 * r };\n  b = { x0: clamp(b.x0, 0, W), y0: clamp(b.y0, 0, H), x1: clamp(b.x1, 0, W), y1: clamp(b.y1, 0, H) };\n  return { hx, hy, r, body: b };\n}\nconst union = (boxes) => ({\n  x0: Math.min(...boxes.map((b) => b.x0)), y0: Math.min(...boxes.map((b) => b.y0)),\n  x1: Math.max(...boxes.map((b) => b.x1)), y1: Math.max(...boxes.map((b) => b.y1)),\n});\n\n// a rectangle with the slot's shape that contains the wanted box\nfunction rectAround(box, pad, A, W, H, minFrac) {\n  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;\n  const bw = (box.x1 - box.x0) * pad, bh = (box.y1 - box.y0) * pad;\n  let w = Math.max(bw, bh * A, W * minFrac);\n  let h = w / A;\n  if (w > W) { w = W; h = w / A; }\n  if (h > H) { h = H; w = h * A; }\n  const left = clamp(cx - w / 2, 0, W - w), top = clamp(cy - h / 2, 0, H - h);\n  const L = Math.round(left), T = Math.round(top);\n  return { left: L, top: T, width: Math.max(1, Math.min(Math.round(w), W - L)), height: Math.max(1, Math.min(Math.round(h), H - T)) };\n}\n\n// ---- NEW (insertion A): keep every head that belongs in the panel fully inside the crop ----\n// The vision \"body\" box often leaves out the top of the head, so wide/medium crops could cut faces off.\nconst headBox = (c, W, H) => ({\n  x0: clamp(c.hx - 1.3 * c.r, 0, W), x1: clamp(c.hx + 1.3 * c.r, 0, W),\n  y0: clamp(c.hy - 1.45 * c.r, 0, H), y1: clamp(c.hy + 1.1 * c.r, 0, H),\n});\n// heads = [{ box, must }]  must = this character belongs in the panel (always keep the head); otherwise only if the head is already in the crop\nfunction keepHeadsInside(rect, heads, A, W, H) {\n  let box = { x0: rect.left, y0: rect.top, x1: rect.left + rect.width, y1: rect.top + rect.height };\n  let changed = false;\n  for (const h of heads) {\n    const hb = h.box;\n    const cx = (hb.x0 + hb.x1) / 2, cy = (hb.y0 + hb.y1) / 2;\n    const centreIn = cx >= box.x0 && cx <= box.x1 && cy >= box.y0 && cy <= box.y1;\n    if (!h.must && !centreIn) continue;\n    if (hb.x0 < box.x0 || hb.x1 > box.x1 || hb.y0 < box.y0 || hb.y1 > box.y1) { box = union([box, hb]); changed = true; }\n  }\n  if (!changed) return rect;\n  const out = rectAround(box, 1.0, A, W, H, 0);\n  // if everything cannot fit (tall characters), faces win over feet: move the crop up to show the highest head\n  const topNeeded = Math.min(...heads.filter((h) => h.must || (h.box.y0 + h.box.y1) / 2 >= out.top).map((h) => h.box.y0));\n  if (Number.isFinite(topNeeded) && out.top > topNeeded) out.top = clamp(Math.floor(topNeeded), 0, Math.max(0, H - out.height));\n  return out;\n}\n\n// ---- NEW (insertion C): no half-visible neighbours at the edges of a crop ----\n// A neighbour that is only partly inside a crop (a sliver of hair at the edge, or half a face) looks like a mistake.\n// This moves or zooms the crop a little, so that every other character's head is either fully inside or fully outside.\n// The faces that belong in the panel are never cut (the \"head guard\" above has priority).\nconst tightHead = (c, W, H) => ({\n  x0: clamp(c.hx - c.r, 0, W), x1: clamp(c.hx + c.r, 0, W),\n  y0: clamp(c.hy - 1.2 * c.r, 0, H), y1: clamp(c.hy + 0.9 * c.r, 0, H),\n});\nconst overlapFrac = (hb, r) => {\n  const ix = Math.max(0, Math.min(hb.x1, r.x1) - Math.max(hb.x0, r.x0));\n  const iy = Math.max(0, Math.min(hb.y1, r.y1) - Math.max(hb.y0, r.y0));\n  const a = (hb.x1 - hb.x0) * (hb.y1 - hb.y0);\n  return a > 0 ? (ix * iy) / a : 0;\n};\n// heads = [{ box (tight head), must (belongs in the panel) }]\nfunction cleanEdges(rect, heads, A, W, H, isClose) {\n  if (rect.top < 0) return { rect, note: 'skipped (extended top)' };\n  const asBox = (r) => ({ x0: r.left, y0: r.top, x1: r.left + r.width, y1: r.top + r.height });\n  const pad = (b) => { const p = 0.12 * (b.x1 - b.x0); return { x0: b.x0 - p, x1: b.x1 + p, y0: b.y0 - p, y1: b.y1 + p }; };\n  const inside = (b, r) => b.x0 >= r.x0 - 1 && b.x1 <= r.x1 + 1 && b.y0 >= r.y0 - 1 && b.y1 <= r.y1 + 1;\n  const isPartial = (h, r) => { if (h.must) return false; const f = overlapFrac(h.box, r); return f > 0.03 && f < 0.92; };\n  const bad = (r) => heads.filter((h) => (h.must ? !inside(h.box, r) : isPartial(h, r))).length;\n  const mustOk = (r) => heads.every((h) => !h.must || inside(pad(h.box), r));\n  let cur = rect;\n  const startBad = bad(asBox(cur));\n  if (startBad === 0) return { rect, note: 'clean' };\n  const ow = rect.width, m = 0.012 * W;\n  for (let round = 0; round < 3; round++) {\n    const curBox = asBox(cur);\n    const curBad = bad(curBox);\n    if (curBad === 0) break;\n    const partial = heads.filter((h) => isPartial(h, curBox));\n    const cands = [];\n    const push = (left, top, width, type, visible) => {\n      width = Math.round(width);\n      const height = Math.round(width / A);\n      if (!(width >= 0.7 * ow && width <= Math.min(W, 1.7 * ow) && height <= H)) return;\n      const r = { left: Math.round(clamp(left, 0, W - width)), top: Math.round(clamp(top, 0, H - height)), width, height };\n      const wanted = visible >= 0.5 ? 'include' : 'exclude';\n      const isIn = type === 'include';\n      const cost = Math.abs(width - ow) / ow + 0.5 * Math.abs((r.left + width / 2) - (cur.left + cur.width / 2)) / ow\n        + ((isIn ? 'include' : 'exclude') === wanted ? 0 : 0.6) + (isIn && isClose ? 0.25 : 0);\n      cands.push({ r, cost });\n    };\n    for (const h of partial) {\n      const hb = h.box, vis = overlapFrac(hb, curBox);\n      const onRight = (hb.x0 + hb.x1) / 2 > (curBox.x0 + curBox.x1) / 2;\n      if (onRight) {\n        const nr = hb.x0 - m;\n        push(cur.left - (curBox.x1 - nr), cur.top, cur.width, 'shift', vis);\n        push(cur.left, cur.top, nr - cur.left, 'shrink', vis);\n        push(cur.left, cur.top + (cur.height - (nr - cur.left) / A) / 2, nr - cur.left, 'shrink', vis);\n      } else {\n        const nl = hb.x1 + m;\n        push(nl, cur.top, cur.width, 'shift', vis);\n        push(nl, cur.top, curBox.x1 - nl, 'shrink', vis);\n        push(nl, cur.top + (cur.height - (curBox.x1 - nl) / A) / 2, curBox.x1 - nl, 'shrink', vis);\n      }\n      const u = union([curBox, { x0: hb.x0 - m, y0: hb.y0 - m, x1: hb.x1 + m, y1: hb.y1 + m }]);\n      const ri = rectAround(u, 1.0, A, W, H, 0);\n      push(ri.left, ri.top, ri.width, 'include', vis);\n    }\n    const good = cands.filter((c) => mustOk(asBox(c.r)) && bad(asBox(c.r)) < curBad).sort((a, b) => (bad(asBox(a.r)) - bad(asBox(b.r))) || (a.cost - b.cost));\n    if (!good.length) break;\n    cur = good[0].r;\n  }\n  const endBad = bad(asBox(cur));\n  return { rect: cur, note: endBad === 0 ? 'fixed' : (endBad < startBad ? 'improved' : 'kept') };\n}\n\n// old fixed crops: backup only\nconst CROP_REGIONS = {\n  full_wide:       { x0: 0,     y0: 0,    x1: 1,    y1: 1    },\n  left_half:       { x0: 0,     y0: 0,    x1: 0.62, y1: 1    },\n  right_half:      { x0: 0.38,  y0: 0,    x1: 1,    y1: 1    },\n  top_half:        { x0: 0,     y0: 0,    x1: 1,    y1: 0.62 },\n  bottom_half:     { x0: 0,     y0: 0.38, x1: 1,    y1: 1    },\n  center_zoom:     { x0: 0.2,   y0: 0.2,  x1: 0.8,  y1: 0.8  },\n  character_focus: { x0: 0.275, y0: 0.15, x1: 0.725,y1: 0.95 }\n};\nconst CHARACTER_FOCUS_OFFSETS = [0, -0.2, 0.2, -0.35, 0.35];\nconst backupFocusCount = {};\nfunction backupRect(panel, W, H) {\n  const region = CROP_REGIONS[panel.crop_strategy] || CROP_REGIONS.full_wide;\n  let { x0, y0, x1, y1 } = region;\n  if (panel.crop_strategy === 'character_focus') {\n    const idx = backupFocusCount[panel.scene_id] || 0;\n    backupFocusCount[panel.scene_id] = idx + 1;\n    const dx = CHARACTER_FOCUS_OFFSETS[idx % CHARACTER_FOCUS_OFFSETS.length];\n    const width = x1 - x0;\n    x0 = Math.max(0, Math.min(1 - width, x0 + dx));\n    x1 = x0 + width;\n  }\n  return { left: Math.round(x0 * W), top: Math.round(y0 * H), width: Math.max(1, Math.round((x1 - x0) * W)), height: Math.max(1, Math.round((y1 - y0) * H)) };\n}\n\n// ---------- put the panels in story order and give each one its slot ----------\nconst ordered = panels\n  .map((p, idx) => ({ p, idx }))\n  .sort((a, b) => ((a.p.page_number || 0) - (b.p.page_number || 0)) || ((a.p.panel_number || 0) - (b.p.panel_number || 0)) || (a.idx - b.idx))\n  .map((o) => o.p);\n\nconst sizes = pageSizes(ordered.length);\nconst slots = [];\nsizes.forEach((sz) => { for (let i = 0; i < sz; i++) slots.push(slotOf(sz, i)); });\n\nconst seen = new Set();            // scene|character|shot already used\nconst sceneCount = {};             // panels done per scene\nconst smallCount = {};             // small-slot panels done per scene\nconst rotCount = {};               // panels without a speaker, per scene\nconst output = [];\n\nfor (let i = 0; i < ordered.length; i++) {\n  const panel = ordered[i];\n  const slot = slots[i];\n  const A = slot.w / slot.h;\n  const sid = panel.scene_id;\n\n  if (!sceneImages.has(sid)) throw new Error(`Crop Comic Panels: no scene image found for scene_id \"${sid}\" (panel ${panel.panel_id}).`);\n  const { W, H } = await sizeOf(sid);\n  const here = located[sid] || {};\n  const k = sceneCount[sid] || 0; sceneCount[sid] = k + 1;\n\n  // who is this panel about?\n  const speakerId = canonId(Array.isArray(panel.dialogue) ? panel.dialogue[0]?.character_id : null);\n  const inPanel = (panel.characters || []).map(canonId).filter((id) => here[id]);\n  let focusId = null;\n  if (speakerId && here[speakerId]) focusId = speakerId;\n  else if (inPanel.length) { const r = rotCount[sid] || 0; rotCount[sid] = r + 1; focusId = inPanel[r % inPanel.length]; }\n  else { const any = Object.keys(here); if (any.length) focusId = any[0]; }\n\n  let rect, shot = 'backup', source = 'backup (old fixed crop)';\n  let shotMust = null;   // which characters this shot must show completely (a close-up shows only its own character)\n  const hasDialogue = Array.isArray(panel.dialogue) && panel.dialogue.length > 0;\n  const objectBox = !hasDialogue ? focusBoxes[sid]?.[panel.panel_id] : null;\n\n  if (objectBox) {\n    // \"object\" panel: show the thing the caption talks about\n    const bx = { x0: objectBox.x0 * W, y0: objectBox.y0 * H, x1: objectBox.x1 * W, y1: objectBox.y1 * H };\n    rect = rectAround(bx, 1.5, A, W, H, 0.35);\n    shot = 'object';\n    source = 'vision (object)';\n  } else if (['object_detail', 'learning_concept', 'cause_effect'].includes(panel.panel_type)) {\n    rect = { left: 0, top: 0, width: W, height: H };\n    source = 'full scene (no reliable object location)';\n  } else if (focusId) {\n    // pick the camera shot: the big slot prefers wide, small slots alternate medium / close\n    let options;\n    if (slot.kind === 'large') options = k === 0 ? ['wide', 'medium'] : ['medium', 'wide'];\n    else {\n      const s = smallCount[sid] || 0; smallCount[sid] = s + 1;\n      options = s % 2 === 0 ? ['medium', 'close'] : ['close', 'medium'];\n    }\n    shot = options.find((o) => !seen.has(`${sid}|${focusId}|${o}`)) || options[0];\n    seen.add(`${sid}|${focusId}|${shot}`);\n\n    const focus = toPx(here[focusId], W, H);\n    const everyoneHere = inPanel.length ? inPanel : Object.keys(here);\n\n    if (shot === 'wide') {\n      const boxes = everyoneHere.map((id) => toPx(here[id], W, H).body);\n      rect = rectAround(union(boxes), 1.15, A, W, H, 0.9);\n      shotMust = new Set(inPanel.length ? inPanel : [focusId]);\n    } else if (shot === 'medium') {\n      let box = focus.body;\n      shotMust = new Set([focusId]);\n      // add the nearest friend only when it keeps the shot really tight (otherwise the medium shot looks like the wide shot)\n      const friends = everyoneHere.filter((id) => id !== focusId).map((id) => ({ id, ...toPx(here[id], W, H) }))\n        .sort((a, b) => Math.hypot(a.hx - focus.hx, a.hy - focus.hy) - Math.hypot(b.hx - focus.hx, b.hy - focus.hy));\n      if (friends.length) {\n        const u = union([focus.body, friends[0].body]);\n        if (u.x1 - u.x0 <= 0.5 * W) { box = u; shotMust.add(friends[0].id); }\n      }\n      rect = rectAround(box, 1.25, A, W, H, 0.5);\n    } else {\n      shotMust = new Set([focusId]);\n      const d = 2 * focus.r;\n      const cy = focus.hy + d * 0.25;                 // a little lower than the head so the shoulders show\n      const boxH = d * 2.2;\n      rect = rectAround({ x0: focus.hx - boxH * A / 2, x1: focus.hx + boxH * A / 2, y0: cy - boxH / 2, y1: cy + boxH / 2 }, 1.0, A, W, H, 0.3);\n      // a close-up must really be closer than the medium shot of the same character, otherwise the two small panels look the same\n      const mediumRef = rectAround(focus.body, 1.25, A, W, H, 0.5);\n      const maxCloseW = Math.max(0.36 * W, 0.66 * mediumRef.width);\n      if (rect.width > maxCloseW) {\n        const cw = maxCloseW, ch = cw / A;\n        rect = rectAround({ x0: focus.hx - cw / 2, x1: focus.hx + cw / 2, y0: cy - ch / 2, y1: cy + ch / 2 }, 1.0, A, W, H, 0.2);\n      }\n    }\n    source = 'vision';\n  } else {\n    rect = backupRect(panel, W, H);\n  }\n\n  // ---- NEW (insertion B): head guard - make sure the heads of the characters in this panel are not cut off ----\n  if (source === 'vision' && shot !== 'object') {\n    const mustIds = new Set([...(shotMust || (inPanel.length ? inPanel : [focusId])), focusId].filter(Boolean));\n    rect = keepHeadsInside(rect, Object.keys(here).map((id) => ({ box: headBox(toPx(here[id], W, H), W, H), must: mustIds.has(id) })), A, W, H);\n  }\n\n  // ---- NEW (insertion C): no half-visible neighbours at the edges of the crop ----\n  let edgeNote = 'n/a';\n  if (source === 'vision' && shot !== 'object') {\n    const mustIds2 = new Set([...(shotMust || (inPanel.length ? inPanel : [focusId])), focusId].filter(Boolean));\n    const res = cleanEdges(rect, Object.keys(here).map((id) => ({ box: tightHead(toPx(here[id], W, H), W, H), must: mustIds2.has(id) })), A, W, H, shot === 'close');\n    rect = res.rect; edgeNote = res.note;\n  }\n\n  // speech bubble room: when somebody speaks, keep free space above the speaker's head\n  // (the bubble goes there, so it never has to cover a face)\n  if (hasDialogue && speakerId && here[speakerId] && source === 'vision') {\n    const sp0 = toPx(here[speakerId], W, H);\n    const headTop = sp0.hy - 1.15 * sp0.r;\n    const needScene = BUBBLE_ROOM / (slot.w / rect.width);\n    if (headTop - rect.top < needScene) {\n      const want = Math.round(headTop - needScene);\n      if (want >= 0) rect.top = clamp(want, 0, H - rect.height);\n      else rect.top = -Math.min(-want, Math.round(0.4 * rect.height));   // head is at the very top of the picture: add extra sky above (see below)\n    }\n  }\n\n  let panelBuf;\n  if (rect.top < 0) {\n    // extra room above the head: the picture is extended upwards with a smooth colour field taken from its top edge\n    // (heavily smoothed sideways so there are no streaks), and the join is faded so there is no visible line\n    const pad = -rect.top;\n    const keep = rect.height - pad;\n    const FADE = Math.max(8, Math.min(60, Math.round(keep * 0.08)));\n    const bodyRaw = await sharp(sceneImages.get(sid)).extract({ left: rect.left, top: 0, width: rect.width, height: keep }).toBuffer();\n    const mask = Buffer.from(`<svg width=\"${rect.width}\" height=\"${keep}\" xmlns=\"http://www.w3.org/2000/svg\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\"${(FADE / keep).toFixed(4)}\" stop-color=\"#fff\" stop-opacity=\"1\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"1\"/></linearGradient></defs><rect width=\"100%\" height=\"100%\" fill=\"url(#g)\"/></svg>`);\n    const body = await sharp(bodyRaw).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();\n    const edgeH = Math.max(1, Math.min(40, H));\n    const small = await sharp(sceneImages.get(sid)).extract({ left: rect.left, top: 0, width: rect.width, height: edgeH }).resize({ width: 6, height: 1, fit: 'fill' }).toBuffer();   // average colour of the top edge, 6 colours across\n    const field = await sharp(small).resize({ width: rect.width, height: rect.height, fit: 'fill', kernel: 'cubic' }).blur(30).toBuffer();\n    panelBuf = await sharp(field).composite([{ input: body, left: 0, top: pad }]).jpeg({ quality: 95 }).toBuffer();\n  } else {\n    panelBuf = await sharp(sceneImages.get(sid)).extract(rect).jpeg({ quality: 95 }).toBuffer();\n  }\n  const cropped = await sharp(panelBuf)\n    .resize({ width: MAX_PANEL_WIDTH, withoutEnlargement: true })\n    .jpeg({ quality: 90 })\n    .toBuffer();\n\n  // where does the speaker stand inside this crop? (backup for the bubble if its own vision step fails)\n  let speakerSide = panel.speaker_side ?? null, headY = panel.head_y ?? null;\n  if (speakerId && here[speakerId]) {\n    const sp = toPx(here[speakerId], W, H);\n    const fx = (sp.hx - rect.left) / rect.width, fy = (sp.hy - rect.top) / rect.height;\n    if (fx > 0.02 && fx < 0.98 && fy > 0.02 && fy < 0.98) {\n      speakerSide = fx < 0.38 ? 'left' : fx > 0.62 ? 'right' : 'center';\n      headY = clamp(fy, 0.15, 0.85);\n    }\n  }\n\n  // every head that is visible in this crop (as fractions of the crop), so the bubble step can keep off faces\n  const headsInCrop = [];\n  for (const id of Object.keys(here)) {\n    const c = toPx(here[id], W, H);\n    const fx = (c.hx - rect.left) / rect.width, fy = (c.hy - rect.top) / rect.height;\n    if (fx > -0.15 && fx < 1.15 && fy > -0.15 && fy < 1.15) {\n      headsInCrop.push({ id, fx: +clamp(fx, 0, 1).toFixed(3), fy: +clamp(fy, 0, 1).toFixed(3), fr: +clamp(c.r / rect.width, 0.05, 0.4).toFixed(3), sp: id === speakerId });\n    }\n  }\n\n  output.push({\n    json: {\n      panel_id: panel.panel_id,\n      page_number: panel.page_number,\n      scene_id: panel.scene_id,\n      panel_number: panel.panel_number,\n      panel_type: panel.panel_type,\n      crop_strategy: panel.crop_strategy,\n      characters: panel.characters,\n      dialogue: panel.dialogue,\n      visible_caption: panel.visible_caption,\n      learning_point: panel.learning_point,\n      text_density: panel.text_density,\n      speaker_side: speakerSide,\n      head_y: headY,\n      shot,\n      focus_character: focusId,\n      crop_source: source,\n      slot_kind: slot.kind,\n      heads_in_crop: headsInCrop,\n      edge_note: edgeNote,\n      vision_note: visionFailed.length ? `vision could not read scene(s): ${visionFailed.join(', ')}` : 'vision ok'\n    },\n    binary: {\n      panel_image: {\n        data: cropped.toString('base64'),\n        mimeType: 'image/jpeg',\n        fileName: `${panel.panel_id}.jpg`\n      }\n    }\n  });\n}\n\nreturn output;"
}
```

### 56. Comic Page Layout

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Crop Comic Panels [main 0 -> 0]
- **Configured output** Build Speaker Locator Requests [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Crop Comic Panels
- **Actual output** JSON keys page_number, page_title, panel_count, panels · binary page_image · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const sharp = require('sharp');\n\n// ============================================================\n// PHASE 6 — COMIC PAGE LAYOUT\n// Every page gets 3 panels: 1 large panel on top, 2 smaller panels below.\n// Panels are taken in story order and regrouped into pages of 3,\n// so 12 panels = 4 pages, 15 panels = 5 pages, and so on.\n// If the panel count does not divide by 3, the last page(s) get 2 panels\n// (stacked, one above the other) instead of leaving an ugly gap.\n// No text/captions/speech bubbles yet (they are added in a later node).\n// ============================================================\n\nconst PAGE_WIDTH = 1600;\nconst PAGE_HEIGHT = 2200;\nconst MARGIN = 40;\nconst GAP = 24;\nconst PANELS_PER_PAGE = 3;\n\nfunction computeLayout(panelCount) {\n  const innerW = PAGE_WIDTH - 2 * MARGIN;\n  const innerH = PAGE_HEIGHT - 2 * MARGIN;\n\n  if (panelCount <= 0) return [];\n\n  // 1 panel: the whole page\n  if (panelCount === 1) {\n    return [{ left: MARGIN, top: MARGIN, width: innerW, height: innerH }];\n  }\n\n  // 2 panels: one above the other, both wide\n  if (panelCount === 2) {\n    const topH = Math.floor((innerH - GAP) / 2);\n    return [\n      { left: MARGIN, top: MARGIN, width: innerW, height: topH },\n      { left: MARGIN, top: MARGIN + topH + GAP, width: innerW, height: innerH - topH - GAP }\n    ];\n  }\n\n  // 3 panels: 1 large on top, 2 smaller below\n  const topH = Math.floor(innerH * 0.56);\n  const bottomH = innerH - topH - GAP;\n  const bottomW = Math.floor((innerW - GAP) / 2);\n  return [\n    { left: MARGIN, top: MARGIN, width: innerW, height: topH },\n    { left: MARGIN, top: MARGIN + topH + GAP, width: bottomW, height: bottomH },\n    { left: MARGIN + bottomW + GAP, top: MARGIN + topH + GAP, width: innerW - bottomW - GAP, height: bottomH }\n  ];\n}\n\n// Decide how many panels each page gets. Mostly 3; leftovers become 2-panel pages.\nfunction pageSizes(total) {\n  if (total <= 0) return [];\n  const sizes = [];\n  let left = total;\n  while (left > 0) {\n    if (left === 4) { sizes.push(2, 2); left = 0; }      // 4 = 2 + 2 (never a lonely 1)\n    else if (left === 1 && sizes.length > 0) {           // 1 left over: take one panel back from the previous page\n      sizes[sizes.length - 1] = 2; sizes.push(2); left = 0;\n    }\n    else if (left >= PANELS_PER_PAGE) { sizes.push(PANELS_PER_PAGE); left -= PANELS_PER_PAGE; }\n    else { sizes.push(left); left = 0; }\n  }\n  return sizes;\n}\n\n// Gather all panel items (one per panel, from Crop Comic Panels)\nconst panelItems = $input.all();\nif (panelItems.length === 0) {\n  throw new Error('Comic Page Layout: no panels received from Crop Comic Panels.');\n}\n\n// Pull page titles from the validation result (same final 'ok' object)\nconst validationResult = $('Panel JSON Validation').last().json;\nconst pageTitleById = {};\n(validationResult.pages || []).forEach(pg => { pageTitleById[pg.page_number] = pg.page_title; });\n\n// Put ALL panels in story order (planner page, then panel number), ignoring how the planner grouped them\nconst ordered = panelItems\n  .map((item, idx) => ({ item, idx }))\n  .sort((a, b) =>\n    ((a.item.json.page_number || 0) - (b.item.json.page_number || 0)) ||\n    ((a.item.json.panel_number || 0) - (b.item.json.panel_number || 0)) ||\n    (a.idx - b.idx))\n  .map(o => o.item);\n\n// Cut into pages\nconst sizes = pageSizes(ordered.length);\nconst output = [];\nlet cursor = 0;\n\nfor (let p = 0; p < sizes.length; p++) {\n  const items = ordered.slice(cursor, cursor + sizes[p]);\n  cursor += sizes[p];\n  const pageNumber = p + 1;\n\n  const rects = computeLayout(items.length);\n  const composites = [];\n  const panelLayoutInfo = [];\n\n  for (let i = 0; i < items.length; i++) {\n    const item = items[i];\n    const rect = rects[i];\n\n    if (!item.binary || !item.binary.panel_image || !item.binary.panel_image.data) {\n      throw new Error(`Comic Page Layout: panel \"${item.json.panel_id}\" has no panel_image binary.`);\n    }\n\n    const buf = Buffer.from(item.binary.panel_image.data, 'base64');\n    const fitted = await sharp(buf)\n      .resize({ width: rect.width, height: rect.height, fit: 'cover', position: 'centre' })\n      .jpeg()\n      .toBuffer();\n\n    composites.push({ input: fitted, left: rect.left, top: rect.top });\n    panelLayoutInfo.push({\n      panel_id: item.json.panel_id,\n      scene_id: item.json.scene_id ?? null,\n      characters: item.json.characters ?? [],\n      rect,\n      dialogue: item.json.dialogue,\n      visible_caption: item.json.visible_caption,\n      speaker_side: item.json.speaker_side ?? null,\n      head_y: item.json.head_y ?? null,\n      heads: item.json.heads_in_crop ?? [],\n      learning_point: item.json.learning_point,\n      text_density: item.json.text_density\n    });\n  }\n\n  const pageBuffer = await sharp({\n    create: { width: PAGE_WIDTH, height: PAGE_HEIGHT, channels: 3, background: { r: 255, g: 255, b: 255 } }\n  })\n    .composite(composites)\n    .jpeg({ quality: 92 })\n    .toBuffer();\n\n  // page title: the title of the planner page that the first panel of this page came from\n  const firstOriginalPage = items[0].json.page_number;\n\n  output.push({\n    json: {\n      page_number: pageNumber,\n      page_title: pageTitleById[firstOriginalPage] || null,\n      panel_count: items.length,\n      panels: panelLayoutInfo\n    },\n    binary: {\n      page_image: {\n        data: pageBuffer.toString('base64'),\n        mimeType: 'image/jpeg',\n        fileName: `page_${pageNumber}.jpg`\n      }\n    }\n  });\n}\n\nreturn output;"
}
```

### 57. Add Bubbles and Captions

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Locate Speakers (Groq Vision)1 [main 0 -> 0]
- **Configured output** Build Adventure Image Request1 [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Locate Speakers (Groq Vision)1
- **Actual output** JSON keys page_file, page_number, page_title, panel_count, panels, speaker_positions · binary data · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const sharp = require('sharp');\n\n// ===== SETTINGS =====\nconst FONT_FAMILY = 'Comic Neue';\nconst FONT_BOLD_FILE = '';   // leave '' if Comic Neue is already installed in your container. Otherwise put the .ttf path here.\nconst INK = '#141414';\nconst CAPTION_FILL = '#FFF2B3';\nconst CAPTION_SIZE = 34;\nconst BUBBLE_SIZE = 40;\nconst PANEL_BORDER = 7;\nconst BUBBLE_STROKE = 5;\nconst CAPTION_STROKE = 4;\nconst FACE_SAFETY = 1.35;    // how much bigger than the measured size a face is treated (the vision model often draws heads too small). Higher = bubbles stay further from faces.\nconst FACE_MIN = 0.18;       // smallest face radius, as a share of the panel's short side\n// =====================\n\nconst esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');\nconst clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));\nconst errText = (e) => (e && e.message) ? e.message : String(e);\n\nasync function textImage(text, size, maxWidth) {\n  const opts = {\n    text: `<span foreground=\"${INK}\">${esc(text)}</span>`,\n    font: `${FONT_FAMILY} Bold ${size}`,\n    width: Math.round(maxWidth),\n    align: 'centre',\n    rgba: true,\n    spacing: Math.round(size * 0.12),\n  };\n  if (FONT_BOLD_FILE) opts.fontfile = FONT_BOLD_FILE;\n  const raw = await sharp({ text: opts }).png().toBuffer();\n  const t = await sharp(raw).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });\n  return { buf: t.data, w: t.info.width, h: t.info.height };\n}\n\nasync function fitText(text, size, panelW, widths, maxLines = 2) {\n  let best = null;\n  for (const f of widths) {\n    best = await textImage(text, size, panelW * f);\n    if (Math.round(best.h / (size * 1.2)) <= maxLines) break;\n  }\n  return best;\n}\n\n// ---------- who is who (from the Character Bible, so it works for any story) ----------\nconst castList = (() => { try { return $('Validation1').first().json.data.character_bible || []; } catch (e) { return []; } })();\nconst normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();\nfunction findCharacter(ref) {\n  const key = normName(ref);\n  if (!key) return null;\n  for (const c of castList) if (normName(c.character_id) === key || normName(c.name) === key) return c;\n  for (const c of castList) {\n    const words = new Set([...normName(c.character_id).split(' '), ...normName(c.name).split(' ')]);\n    if (words.has(key)) return c;\n  }\n  return null;\n}\nfunction sameCharacter(who, c) {\n  const k = normName(who);\n  if (!k || !c) return false;\n  return k === normName(c.name) || k === normName(c.character_id) || k === normName(c.name || c.character_id).split(' ')[0];\n}\n\n// ---------- read the answer of the vision model (only used for panels where the crop step could not find the speaker) ----------\nfunction parseVisionAnswer(resp) {\n  let text = resp?.choices?.[0]?.message?.content ?? resp?.body?.choices?.[0]?.message?.content ?? '';\n  if (typeof text !== 'string') text = JSON.stringify(text);\n  text = text.replace(/<think>[\\s\\S]*?<\\/think>/gi, '').replace(/```json/gi, '').replace(/```/g, '').trim();\n  const start = text.indexOf('{');\n  const end = text.lastIndexOf('}') + 1;\n  if (start === -1 || end <= start) return null;\n  try { return JSON.parse(text.slice(start, end)); } catch (e) { return null; }\n}\n\n// numbers from the model are on a 0-1000 scale (or already 0-1)\nconst frac = (v) => { const n = Number(v); if (!Number.isFinite(n)) return NaN; return n <= 1 ? n : n / 1000; };\n\nfunction applySpeakers(rec, req, resp) {\n  const answer = parseVisionAnswer(resp);\n  req.chunk_panel_indexes.forEach((panelIdx, n) => {\n    const panel = rec.panels[panelIdx];\n    const entry = (answer?.images || []).find((z) => Number(z.image) === n + 1);\n\n    let heads = [];\n    if (entry && Array.isArray(entry.heads)) {\n      heads = entry.heads\n        .map((h) => ({ fx: frac(h.x), fy: frac(h.y), fr: frac(h.r), sp: h.is_speaker === true, who: String(h.who || '') }))\n        .filter((h) => Number.isFinite(h.fx) && Number.isFinite(h.fy))\n        .map((h) => ({ ...h, fx: clamp(h.fx, 0, 1), fy: clamp(h.fy, 0, 1), fr: Number.isFinite(h.fr) ? clamp(h.fr, 0.05, 0.4) : 0.16 }));\n    }\n\n    // older answer format: {\"speakers\":[{\"image\":1,\"found\":true,\"head_x\":..,\"head_y\":..}]}\n    if (!heads.some((h) => h.sp)) {\n      const s = (answer?.speakers || []).find((z) => Number(z.image) === n + 1);\n      const hx = frac(s?.head_x), hy = frac(s?.head_y);\n      if (s && s.found !== false && Number.isFinite(hx) && Number.isFinite(hy)) {\n        heads.push({ fx: clamp(hx, 0, 1), fy: clamp(hy, 0, 1), fr: 0.16, sp: true });\n      }\n    }\n\n    // the head that the model NAMED as the planned speaker wins; if that is not clear, the head it marked as speaker\n    const expected = findCharacter(panel.speaker_id);\n    const named = expected ? heads.filter((h) => sameCharacter(h.who, expected)) : [];\n    const speaker = named.length === 1 ? named[0] : heads.find((h) => h.sp);\n    if (!speaker) return;   // keep what the panel already has (head positions from the crop step, or the planner guess)\n    heads.forEach((h) => { h.sp = h === speaker; });\n    panel.speaker_head = speaker;\n    panel.other_heads = heads.filter((h) => h !== speaker);\n    rec.positions[panelIdx] = {\n      panel: panelIdx + 1, source: 'vision (second check)', speaker_note: panel.speaker_fix || undefined, matched_by: named.length === 1 ? 'name' : 'mark',\n      head_x: +speaker.fx.toFixed(2), head_y: +speaker.fy.toFixed(2), head_r: +speaker.fr.toFixed(2),\n      other_heads: panel.other_heads.length,\n    };\n  });\n}\n\n// head positions that the Crop step already worked out (no extra AI call needed)\nfunction useCropHeads(rec, panel, panelIdx) {\n  const heads = (panel.heads || [])\n    .map((h) => ({ fx: Number(h.fx), fy: Number(h.fy), fr: Number(h.fr), sp: h.sp === true }))\n    .filter((h) => Number.isFinite(h.fx) && Number.isFinite(h.fy))\n    .map((h) => ({ ...h, fx: clamp(h.fx, 0, 1), fy: clamp(h.fy, 0, 1), fr: Number.isFinite(h.fr) ? clamp(h.fr, 0.05, 0.4) : 0.16 }));\n  const speaker = heads.find((h) => h.sp);\n  if (!speaker) {\n    rec.positions[panelIdx] = { panel: panelIdx + 1, source: 'fallback (planner guess)' };\n    return;\n  }\n  panel.speaker_head = speaker;\n  panel.other_heads = heads.filter((h) => h !== speaker);\n  rec.positions[panelIdx] = {\n    panel: panelIdx + 1, source: 'crop step',\n    head_x: +speaker.fx.toFixed(2), head_y: +speaker.fy.toFixed(2), head_r: +speaker.fr.toFixed(2),\n    other_heads: panel.other_heads.length,\n  };\n}\n\n// ---------- bubble placement (keeps bubbles off faces, bodies and the caption) ----------\nfunction distPointToEllipse(px, py, cx, cy, rx, ry) {\n  const nx = (px - cx) / rx, ny = (py - cy) / ry;\n  if (nx * nx + ny * ny <= 1) return 0;\n  let best = Infinity;\n  for (let i = 0; i < 48; i++) {\n    const a = (i / 48) * Math.PI * 2;\n    const d = Math.hypot(px - (cx + rx * Math.cos(a)), py - (cy + ry * Math.sin(a)));\n    if (d < best) best = d;\n  }\n  return best;\n}\n\nfunction rectsOverlap(a, b) {\n  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;\n}\n\nfunction placeBubble({ x, y, w, h, rx, ry, capRect, speaker, others, bodies = [] }) {\n  const margin = 26;\n  const minX = x + margin + rx, maxX = x + w - margin - rx;\n  const minY = y + margin + ry, maxY = Math.max(minY, y + h - margin - ry);   // the whole panel may be used when the top is full of faces\n  const xs = [], ys = [];\n  if (minX >= maxX) xs.push((minX + maxX) / 2); else for (let v = minX; v <= maxX; v += 16) xs.push(v);\n  for (let v = minY; v <= maxY; v += 16) ys.push(v);\n\n  let best = null;\n  for (const cx of xs) {\n    for (const cy of ys) {\n      let cost = 0;\n      if (capRect && rectsOverlap({ x: cx - rx - 14, y: cy - ry - 14, w: 2 * rx + 28, h: 2 * ry + 28 }, capRect)) cost += 8000;\n\n      for (const hd of [speaker, ...others]) {\n        const d = distPointToEllipse(hd.px, hd.py, cx, cy, rx, ry);\n        const need = hd.pr + 8;\n        if (d < need) cost += 6000 + (need - d) * 30;\n      }\n\n      // do not cover the bodies (the area below each head)\n      const bb = { x: cx - rx, y: cy - ry, w: 2 * rx, h: 2 * ry };\n      for (const b of bodies) {\n        const ox = Math.min(bb.x + bb.w, b.x + b.w) - Math.max(bb.x, b.x);\n        const oy = Math.min(bb.y + bb.h, b.y + b.h) - Math.max(bb.y, b.y);\n        if (ox > 0 && oy > 0) cost += (ox * oy) / (bb.w * bb.h) * 3500;\n      }\n\n      const dist = Math.hypot(speaker.px - cx, speaker.py - cy);\n      cost += dist * 0.6;\n      cost += ((cy - y) / h) * 150;                            // prefer the upper part of the panel\n      if (cy > speaker.py - speaker.pr * 0.6) cost += 400;   // prefer the bubble above the speaker\n\n      // the tail must not run across another character's head\n      for (let k = 1; k <= 10; k++) {\n        const t = k / 10;\n        const qx = cx + (speaker.px - cx) * t, qy = cy + (speaker.py - cy) * t;\n        if (Math.hypot(qx - speaker.px, qy - speaker.py) < speaker.pr) break;   // reached the speaker's head\n        for (const o of others) {\n          if (Math.hypot(qx - o.px, qy - o.py) < o.pr + 6) { cost += 2500; break; }\n        }\n      }\n\n      if (!best || cost < best.cost) best = { cx, cy, cost };\n    }\n  }\n  return best;\n}\n\n// ---------- drawing ----------\nfunction finalizePanel(p) {\n  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();\n  const out = { ...p };\n  if (out.dialogue && norm(out.dialogue) === norm(out.caption)) out.caption = '';\n  return out;\n}\n\nasync function renderPage(pageBuffer, panelsIn) {\n  const meta = await sharp(pageBuffer).metadata();\n  const W = meta.width, H = meta.height;\n  const panels = panelsIn.map(finalizePanel);\n  const shapes = [];\n  const textLayers = [];\n  let borders = '';\n\n  for (const p of panels) {\n    const { x, y, w, h } = p;\n    let capRect = null;\n    let capLayout = null;   // caption box is drawn after we know where the bubble goes\n\n    if (p.caption) {\n      const t = await fitText(p.caption, CAPTION_SIZE, w, [0.5, 0.6, 0.7]);\n      const padX = 22, padY = 14;\n      capLayout = { t, padX, padY, bw: t.w + padX * 2, bh: t.h + padY * 2 };\n      capRect = { x: x + 18, y: y + 18, w: capLayout.bw + 5, h: capLayout.bh + 5 };   // default: top-left\n    }\n\n    if (p.dialogue) {\n      let t, rx, ry, spot;\n\n      // where is the speaker, and where are the other faces?\n      const toPx = (hd) => ({ px: x + w * hd.fx, py: y + h * hd.fy, pr: Math.max(hd.fr * w * FACE_SAFETY, FACE_MIN * Math.min(w, h)) });   // safety margin around faces (the model often draws heads too small)\n      let speaker, others;\n      if (p.speaker_head) {\n        speaker = toPx(p.speaker_head);\n        others = (p.other_heads || []).map(toPx);\n      } else {\n        // fallback: the planner's guess (left / center / right)\n        const sideX = { left: 0.27, center: 0.5, right: 0.73 }[p.speaker_side] ?? 0.5;\n        speaker = { px: x + w * sideX, py: y + h * (Number.isFinite(p.head_y) ? p.head_y : 0.5), pr: 0.16 * Math.min(w, h * 0.9) };\n        others = [];\n      }\n\n      // bodies = the area under each head (a bubble should not cover the characters)\n      const bodies = [speaker, ...others].map((hd) => { const r0 = hd.pr / FACE_SAFETY; return { x: hd.px - r0 * 1.3, y: hd.py, w: r0 * 2.6, h: r0 * 5.5 }; });\n      const capOptions = capLayout\n        ? [{ pos: 'top', rect: capRect }, { pos: 'bottom', rect: { x: x + 18, y: y + h - 18 - capLayout.bh - 5, w: capRect.w, h: capRect.h } }]\n        : [{ pos: null, rect: null }];\n      let chosen = null;\n      for (const opt of capOptions) {\n        let tt, rrx, rry, sp;\n        for (const k of [1, 0.88, 0.78, 0.68]) {   // if the faces leave no room, try smaller text\n          tt = await fitText(p.dialogue, Math.round(BUBBLE_SIZE * k), w, [0.34, 0.42, 0.5]);\n          rrx = (tt.w / 2) * 1.42 + 26;\n          rry = (tt.h / 2) * 1.42 + 20;\n          sp = placeBubble({ x, y, w, h, rx: rrx, ry: rry, capRect: opt.rect, speaker, others, bodies });\n          if (sp && sp.cost < 3000) break;\n        }\n        const total = sp.cost + (opt.pos === 'bottom' ? 120 : 0);\n        if (!chosen || total < chosen.total) chosen = { total, t: tt, rx: rrx, ry: rry, spot: sp, pos: opt.pos, rect: opt.rect };\n      }\n      t = chosen.t; rx = chosen.rx; ry = chosen.ry; spot = chosen.spot;\n      if (capLayout) { capRect = chosen.rect; capLayout.pos = chosen.pos; }\n      const cx = spot.cx, cy = spot.cy;\n\n      const dx = speaker.px - cx, dy = speaker.py - cy;\n      const len = Math.hypot(dx, dy) || 1;\n      const ux = dx / len, uy = dy / len;\n      const edge = 1 / Math.sqrt((ux / rx) ** 2 + (uy / ry) ** 2);   // distance from the bubble center to its edge, toward the speaker\n      const tipLen = clamp(len - speaker.pr * 1.1 - 8, edge + 35, edge + 700);   // tail stops just before the face\n      const tip = { x: cx + ux * tipLen, y: cy + uy * tipLen };\n\n      const tAng = Math.atan2((tip.y - cy) / ry, (tip.x - cx) / rx);\n      const spread = 0.22;\n      const pt = (a, k = 1) => ({ x: cx + rx * k * Math.cos(a), y: cy + ry * k * Math.sin(a) });\n      const b1 = pt(tAng - spread), b2 = pt(tAng + spread);\n      const i1 = pt(tAng - spread * 0.8, 0.9), i2 = pt(tAng + spread * 0.8, 0.9);\n      const f = (n) => n.toFixed(1);\n      const midA = { x: (b1.x + tip.x) / 2 + (tip.y - b1.y) * 0.12, y: (b1.y + tip.y) / 2 - (tip.x - b1.x) * 0.12 };\n      const midB = { x: (b2.x + tip.x) / 2 + (tip.y - b2.y) * 0.12, y: (b2.y + tip.y) / 2 - (tip.x - b2.x) * 0.12 };\n      const curves = ` Q ${f(midA.x)} ${f(midA.y)} ${f(tip.x)} ${f(tip.y)} Q ${f(midB.x)} ${f(midB.y)} ${f(b2.x)} ${f(b2.y)}`;\n      const tailStroke = `M ${f(b1.x)} ${f(b1.y)}${curves} Z`;\n      const tailFill = `M ${f(i1.x)} ${f(i1.y)} L ${f(b1.x)} ${f(b1.y)}${curves} L ${f(i2.x)} ${f(i2.y)} Z`;\n      const s = BUBBLE_STROKE;\n\n      shapes.push(\n        `<ellipse cx=\"${cx + 5}\" cy=\"${cy + 6}\" rx=\"${rx}\" ry=\"${ry}\" fill=\"#000\" opacity=\"0.18\"/>`,\n        `<ellipse cx=\"${cx}\" cy=\"${cy}\" rx=\"${rx}\" ry=\"${ry}\" fill=\"#000\" stroke=\"${INK}\" stroke-width=\"${s * 2}\"/>`,\n        `<path d=\"${tailStroke}\" fill=\"#000\" stroke=\"${INK}\" stroke-width=\"${s * 2}\" stroke-linejoin=\"round\"/>`,\n        `<ellipse cx=\"${cx}\" cy=\"${cy}\" rx=\"${rx}\" ry=\"${ry}\" fill=\"#fff\"/>`,\n        `<path d=\"${tailFill}\" fill=\"#fff\"/>`\n      );\n      textLayers.push({ input: t.buf, left: Math.round(cx - t.w / 2), top: Math.round(cy - t.h / 2) });\n    }\n\n    if (capLayout) {\n      const { t: ct, padX, padY, bw, bh } = capLayout;\n      const bx = capRect.x, by = capRect.y;\n      shapes.push(\n        `<rect x=\"${bx + 5}\" y=\"${by + 5}\" width=\"${bw}\" height=\"${bh}\" fill=\"#000\" opacity=\"0.28\"/>`,\n        `<rect x=\"${bx}\" y=\"${by}\" width=\"${bw}\" height=\"${bh}\" fill=\"${CAPTION_FILL}\" stroke=\"${INK}\" stroke-width=\"${CAPTION_STROKE}\"/>`\n      );\n      textLayers.push({ input: ct.buf, left: Math.round(bx + padX), top: Math.round(by + padY) });\n    }\n\n    borders += `<rect x=\"${x + PANEL_BORDER / 2}\" y=\"${y + PANEL_BORDER / 2}\" width=\"${w - PANEL_BORDER}\" height=\"${h - PANEL_BORDER}\" fill=\"none\" stroke=\"${INK}\" stroke-width=\"${PANEL_BORDER}\"/>`;\n  }\n\n  const svg = (inner) => Buffer.from(`<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"${W}\" height=\"${H}\">${inner}</svg>`);\n  return sharp(pageBuffer)\n    .composite([\n      { input: svg(borders), left: 0, top: 0 },\n      { input: svg(shapes.join('')), left: 0, top: 0 },\n      ...textLayers,\n    ])\n    .jpeg({ quality: 92 })\n    .toBuffer();\n}\n\n// ===== put the head positions together with the pages, then draw =====\nconst reqItems = $('Build Speaker Locator Requests').all();\nconst respItems = $input.all();\nconst pages = new Map();\n\nreqItems.forEach((rq, k) => {\n  const m = rq.json;\n  if (!pages.has(m.page_index)) {\n    const rec0 = { meta: m, panels: m.panels.map((p) => ({ ...p })), positions: {}, page_b64: null };\n    rec0.panels.forEach((p, i) => { if (p.dialogue) useCropHeads(rec0, p, i); });\n    pages.set(m.page_index, rec0);\n  }\n  const rec = pages.get(m.page_index);\n  if (m.page_b64) rec.page_b64 = m.page_b64;\n  applySpeakers(rec, m, respItems[k]?.json || {});\n});\n\nconst results = [];\nconst problems = [];\nfor (const [pageIndex, rec] of [...pages.entries()].sort((a, b) => a[0] - b[0])) {\n  try {\n    if (!rec.page_b64) throw new Error('Page image missing for page index ' + pageIndex);\n    const jpg = await renderPage(Buffer.from(rec.page_b64, 'base64'), rec.panels);\n    const pj = rec.meta.page_json || {};\n    const name = `page_${pj.page_number ?? pageIndex + 1}.jpg`;\n    results.push({\n      json: { ...pj, page_file: name, speaker_positions: Object.values(rec.positions) },\n      binary: { data: await this.helpers.prepareBinaryData(jpg, name, 'image/jpeg') },\n    });\n  } catch (e) {\n    problems.push({ page_index: pageIndex, error: errText(e) });\n  }\n}\n\nif (problems.length) throw new Error('ADD BUBBLES PROBLEM: ' + JSON.stringify(problems).slice(0, 3000));\nreturn results;"
}
```

### 58. Build Speaker Locator Requests

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Comic Page Layout [main 0 -> 0]
- **Configured output** Locate Speakers (Groq Vision)1 [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Comic Page Layout
- **Actual output** JSON keys body, chunk_index, chunk_panel_indexes, crop_sizes, page_b64, page_index, page_json, panels · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const sharp = require('sharp');\n\n// ===== SETTINGS =====\nconst VISION_MODEL = 'qwen/qwen3.8-27b';   // vision model on Groq\nconst MAX_IMAGES = 3;                       // Groq allows max 3 images per request\nconst CROP_WIDTH = 640;                     // panel pictures are shrunk to this width before sending\nconst VERIFY_MODE = 'missing';              // 'missing' = ask the vision model again ONLY for speech panels where Crop Comic Panels could not find the speaker (recommended)\n                                            // 'all'     = ask again for every speech panel (more calls)\n                                            // 'none'    = never ask again\n// =====================\n\nconst errText = (e) => (e && e.message) ? e.message : String(e);\nconst num = (...vals) => { for (const v of vals) { if (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v))) return Number(v); } return NaN; };\n\n// character info (name + look) so the vision model can tell the characters apart\nconst characters = {};\ntry {\n  const bible = $('Validation1').first().json.data.character_bible || [];\n  bible.forEach((c) => { characters[c.character_id] = c; });\n} catch (e) { /* fine, we continue without it */ }\n\n// ---------- who is who (works for any story: everything comes from the Character Bible) ----------\nconst castList = Object.values(characters);\nconst normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();\nfunction findCharacter(ref) {\n  const key = normName(ref);\n  if (!key) return null;\n  for (const c of castList) if (normName(c.character_id) === key || normName(c.name) === key) return c;\n  for (const c of castList) {\n    const words = new Set([...normName(c.character_id).split(' '), ...normName(c.name).split(' ')]);\n    if (words.has(key)) return c;\n  }\n  return null;\n}\nconst firstWord = (c) => normName(c.name || c.character_id).split(' ')[0];\n\n// If the dialogue speaks TO the planned speaker (\"I hear you, Fiona.\"), that character cannot be the one talking.\n// Then the speaker is the one other character of the panel. (Self-introductions like \"I am Fiona\" are fine.)\nfunction fixSpeaker(p) {\n  const spk = findCharacter(p.speaker_id);\n  if (!spk || !p.dialogue) return null;\n  const name = firstWord(spk);\n  if (!name) return null;\n  const text = ' ' + normName(p.dialogue) + ' ';\n  if (!new RegExp('\\\\b' + name + '\\\\b').test(text)) return null;\n  if (new RegExp('\\\\b(i m|i am|im|my name is|name is|this is|call me)\\\\s+(\\\\w+\\\\s+)?' + name + '\\\\b').test(text)) return null;\n  const pool = (Array.isArray(p.characters) && p.characters.length ? p.characters.map(findCharacter).filter(Boolean) : castList)\n    .filter((c) => c.character_id !== spk.character_id);\n  const uniq = [...new Map(pool.map((c) => [c.character_id, c])).values()];\n  if (uniq.length !== 1) return null;\n  return { speaker: uniq[0], note: `dialogue speaks to ${spk.name || spk.character_id}, so the speaker is ${uniq[0].name || uniq[0].character_id}` };\n}\n\nfunction readPanel(p) {\n  const box = p.box || p.rect || p.bbox || p.layout || p.position || {};\n  const x = num(p.x, p.left, box.x, box.left);\n  const y = num(p.y, p.top, box.y, box.top);\n  const w = num(p.w, p.width, box.w, box.width);\n  const h = num(p.h, p.height, box.h, box.height);\n  if (![x, y, w, h].every(Number.isFinite)) {\n    throw new Error('A panel has no x/y/w/h position. Panel fields found: ' + Object.keys(p).join(', ') + ' | sample: ' + JSON.stringify(p).slice(0, 500));\n  }\n  const first = Array.isArray(p.dialogue) ? (p.dialogue[0] || {}) : {};\n  const dialogueText = Array.isArray(p.dialogue) ? (first.text ?? '') : (p.dialogue ?? '');\n  return {\n    x, y, w, h,\n    caption: String(p.caption ?? p.visible_caption ?? '').replace(/^[\"“]|[\"”]$/g, '').trim(),\n    dialogue: String(dialogueText).replace(/^[\"“]|[\"”]$/g, '').trim(),\n    speaker_id: first.character_id || p.speaker || null,\n    speaker_side: ['left', 'center', 'right'].includes(p.speaker_side) ? p.speaker_side : 'center',\n    head_y: Number.isFinite(Number(p.head_y)) && p.head_y !== null ? Number(p.head_y) : 0.5,\n    heads: Array.isArray(p.heads) ? p.heads : [],\n    characters: Array.isArray(p.characters) ? p.characters : null,\n  };\n}\n\nconst CAST_TEXT = castList.map((c) => `${c.name || c.character_id} (${c.visual_identity_summary || 'no description'})`).join('; ');\nconst INTRO =\n  'You are looking at comic book panels for children. For each image, list EVERY character head you can see, even partly visible ones. ' +\n  (CAST_TEXT ? 'The characters of this story are: ' + CAST_TEXT + '. For every head give \"who\": the name of the character it is, copied exactly from this list, or \"other\" if it matches none of them. ' : '') +\n  'Use the description of the speaker (colour, shape, accessories) to tell the characters apart, and mark ONLY the speaker with \"is_speaker\": true. ' +\n  'Return ONLY a JSON object in exactly this form: ' +\n  '{\"images\":[{\"image\":1,\"heads\":[{\"who\":\"Name\",\"x\":500,\"y\":400,\"r\":150,\"is_speaker\":true},{\"who\":\"Name\",\"x\":850,\"y\":500,\"r\":120,\"is_speaker\":false}]}]}. ' +\n  'x and y are the CENTER of the head on a scale from 0 to 1000 (x: 0 = left edge, 1000 = right edge; y: 0 = top edge, 1000 = bottom edge). ' +\n  'r is the head radius on the same 0 to 1000 scale, measured against the image WIDTH (a head that is 30% as wide as the image has r = 150). ' +\n  'If the speaker is not visible in an image, do not mark any head as the speaker for that image. One entry per image, in order.';\n\nconst items = $input.all();\nconst out = [];\nconst problems = [];\n\nfor (let i = 0; i < items.length; i++) {\n  const item = items[i];\n  try {\n    const binaryKeys = Object.keys(item.binary || {});\n    const key = binaryKeys.includes('data') ? 'data' : binaryKeys[0];\n    if (!key) throw new Error('No image found in this item (no binary field).');\n\n    const panelsRaw = item.json.panels || item.json.page?.panels || [];\n    if (!Array.isArray(panelsRaw) || panelsRaw.length === 0) throw new Error('No panels list found in item.json.');\n    const panels = panelsRaw.map(readPanel);\n    panels.forEach((p) => {\n      const fix = p.dialogue ? fixSpeaker(p) : null;\n      if (fix) {\n        p.speaker_id = fix.speaker.character_id;\n        p.heads = p.heads.map((h) => ({ ...h, sp: false }));   // old speaker mark is wrong: ask the vision model again\n        p.speaker_fix = fix.note;\n      }\n    });\n\n    const pageBuffer = await this.helpers.getBinaryDataBuffer(i, key);\n    const meta = await sharp(pageBuffer).metadata();\n\n    const needsCheck = (p) => !!p.dialogue && (VERIFY_MODE === 'all' || (VERIFY_MODE === 'missing' && !p.heads.some((h) => h.sp === true)));\n    const withDialogue = panels.map((p, idx) => ({ p, idx })).filter((o) => needsCheck(o.p));\n    const chunks = [];\n    for (let c = 0; c < withDialogue.length; c += MAX_IMAGES) chunks.push(withDialogue.slice(c, c + MAX_IMAGES));\n    if (chunks.length === 0) chunks.push([]);\n\n    for (let c = 0; c < chunks.length; c++) {\n      const chunk = chunks[c];\n      const cropSizes = [];\n      let body;\n\n      if (chunk.length === 0) {\n        // tiny dummy request so the page still flows through the workflow\n        body = { model: VISION_MODEL, temperature: 0, max_completion_tokens: 20, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: 'Reply with the JSON object {}' }] };\n      } else {\n        const content = [{ type: 'text', text: INTRO }];\n        for (let n = 0; n < chunk.length; n++) {\n          const { p } = chunk[n];\n          const ch = characters[p.speaker_id] || {};\n          const left = Math.max(0, Math.round(p.x));\n          const top = Math.max(0, Math.round(p.y));\n          const width = Math.min(Math.round(p.w), meta.width - left);\n          const height = Math.min(Math.round(p.h), meta.height - top);\n          const crop = await sharp(pageBuffer)\n            .extract({ left, top, width, height })\n            .resize({ width: CROP_WIDTH })\n            .jpeg({ quality: 72 })\n            .toBuffer({ resolveWithObject: true });\n          cropSizes.push({ w: crop.info.width, h: crop.info.height });\n          content.push({ type: 'text', text: `Image ${n + 1}: the speaker is ${ch.name || p.speaker_id || 'unknown'} (${ch.visual_identity_summary || 'no description'}). The speaker says: \"${p.dialogue}\"` });\n          content.push({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + crop.data.toString('base64') } });\n        }\n        body = { model: VISION_MODEL, temperature: 0, max_completion_tokens: 1500, response_format: { type: 'json_object' }, messages: [{ role: 'user', content }] };\n      }\n\n      out.push({\n        json: {\n          page_index: i,\n          chunk_index: c,\n          chunk_panel_indexes: chunk.map((o) => o.idx),\n          crop_sizes: cropSizes,\n          panels,\n          page_json: item.json,\n          page_b64: c === 0 ? pageBuffer.toString('base64') : null,\n          body,\n        },\n      });\n    }\n  } catch (e) {\n    problems.push({ item_number: i, error: errText(e), json_keys: Object.keys(item.json || {}), binary_keys: Object.keys(item.binary || {}) });\n  }\n}\n\nif (problems.length) throw new Error('SPEAKER LOCATOR PROBLEM: ' + JSON.stringify(problems).slice(0, 4000));\nreturn out;"
}
```

### 59. Build Scene Locator Requests

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** If1 [main 1 -> 0]
- **Configured output** Locate Characters (Groq Vision)1 [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** If1
- **Actual output** JSON keys body, chunk_index, panels, scene_ids · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const sharp = require('sharp');\n\n// ============================================================\n// PHASE 6 — BUILD SCENE LOCATOR REQUESTS\n// Prepares ONE vision request per 3 scene pictures. The vision model\n// tells us where each character is in each scene picture, so the next\n// node (Crop Comic Panels) can crop on the right character.\n// ============================================================\n\n// ===== SETTINGS =====\nconst VISION_MODEL = 'qwen/qwen3.8-27b';   // vision model on Groq. Change here if Groq lists a different vision model.\nconst MAX_IMAGES = 1;                       // scenes per request. 1 = safest for Groq rate limits (each request is small)\nconst IMAGE_WIDTH = 640;                    // scene pictures are shrunk to this width before sending\n// =====================\n\nconst result = $input.first().json;\nif (result.outcome !== 'ok') {\n  throw new Error(`Build Scene Locator Requests: Comic Panel Planner did not succeed (outcome: \"${result.outcome}\"). Error: ${result.error || 'unknown'}`);\n}\nconst panels = result.panels;\nif (!Array.isArray(panels) || panels.length === 0) {\n  throw new Error('Build Scene Locator Requests: no panels found in the planner output.');\n}\n\n// character info (name + look) so the vision model can tell the characters apart\nconst characterById = {};\ntry {\n  const bible = $('Validation1').first().json.data.character_bible || [];\n  bible.forEach((c) => { characterById[c.character_id] = c; });\n} catch (e) { /* fine, we continue without it */ }\n\nconst sceneInfo = {};\n(result.scene_contexts || []).forEach((s) => { sceneInfo[s.scene_id] = s; });\n\n// scene pictures (same source the old Crop Comic Panels node used)\nconst sceneImages = new Map();\nfor (const item of $('Verify All Scenes Generated').all()) {\n  const sceneId = item.json?.scene_id;\n  if (sceneId && item.binary?.image?.data) {\n    sceneImages.set(sceneId, Buffer.from(item.binary.image.data, 'base64'));\n  }\n}\n\n// scenes in story order\nconst sceneIds = [];\npanels.forEach((p) => { if (!sceneIds.includes(p.scene_id)) sceneIds.push(p.scene_id); });\nfor (const sid of sceneIds) {\n  if (!sceneImages.has(sid)) throw new Error(`Build Scene Locator Requests: no scene image found for scene_id \"${sid}\".`);\n}\n\n// which characters can appear in a scene\nfunction charactersOfScene(sid) {\n  const ids = new Set([...(sceneInfo[sid]?.characters || [])]);\n  panels.filter((p) => p.scene_id === sid).forEach((p) => (p.characters || []).forEach((c) => ids.add(c)));\n  return [...ids];\n}\n\nconst INTRO =\n  'You are looking at scene pictures from a children\\'s comic book. For each image, find every listed character that is visible and tell where it is. ' +\n  'Return ONLY a JSON object in exactly this form: ' +\n  '{\"images\":[{\"image\":1,\"characters\":[{\"id\":\"nora\",\"head\":{\"x\":500,\"y\":300,\"r\":120},\"body\":{\"x0\":300,\"y0\":200,\"x1\":700,\"y1\":900}}],\"focus\":[{\"panel\":\"panel_6\",\"box\":{\"x0\":100,\"y0\":300,\"x1\":500,\"y1\":800}}]}]}. ' +\n  '\"focus\" is only needed when an image lists captions: then give the box around the main thing that caption talks about (usually an object, not a person). Omit a focus entry if the object or animal is absent or too obscured to locate. Bound the complete visible subject, not just its head or one edge. Leave \"focus\" empty when no captions are listed. ' +\n  'Use the exact \"id\" from the list. All numbers are on a scale from 0 to 1000 (x: 0 = left edge, 1000 = right edge; y: 0 = top edge, 1000 = bottom edge). ' +\n  '\"head\" x and y = the CENTER of the head. r = the head radius measured against the image WIDTH (a head that is 30% as wide as the image has r = 150). ' +\n  '\"body\" = the box around the whole visible character, including the head. Leave out characters that are not visible. Every character id may appear AT MOST ONCE per image (never repeat a character). One entry per image, in order.';\n\nconst out = [];\nfor (let c = 0; c < sceneIds.length; c += MAX_IMAGES) {\n  const chunkIds = sceneIds.slice(c, c + MAX_IMAGES);\n  const content = [];\n  content.push({ type: 'text', text: INTRO });\n  for (let n = 0; n < chunkIds.length; n++) {\n    const sid = chunkIds[n];\n    const list = charactersOfScene(sid).map((id) => {\n      const ch = characterById[id] || {};\n      return `- ${id}: ${ch.name || id} (${ch.visual_identity_summary || 'no description'})`;\n    }).join('\\n');\n    const small = await sharp(sceneImages.get(sid)).resize({ width: IMAGE_WIDTH, withoutEnlargement: true }).jpeg({ quality: 75 }).toBuffer();\n    // captions of \"object\" panels in this scene: the model also tells us where the object is\n    const objectPanels = panels.filter((p) => p.scene_id === sid && ['object_detail', 'learning_concept', 'cause_effect'].includes(p.panel_type) && p.visible_caption && !(Array.isArray(p.dialogue) && p.dialogue.length));\n    const focusText = objectPanels.length\n      ? '\\nCaptions to find in this image (give a \"focus\" box for each):\\n' + objectPanels.map((p) => `- ${p.panel_id}: \"${p.visible_caption}\"`).join('\\n')\n      : '';\n    content.push({ type: 'text', text: `Image ${n + 1} (scene ${sid}). Characters that may appear:\\n${list}${focusText}` });\n    content.push({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + small.toString('base64') } });\n  }\n  out.push({\n    json: {\n      chunk_index: c / MAX_IMAGES,\n      scene_ids: chunkIds,\n      panels: c === 0 ? panels : null,\n      body: {\n        model: VISION_MODEL,\n        temperature: 0,\n        max_completion_tokens: 1500,\n        response_format: { type: 'json_object' },\n        messages: [{ role: 'user', content }],\n      },\n    },\n  });\n}\n\nreturn out;"
}
```

### 60. Locate Characters (Groq Vision)1

- **Type and execution settings** `CUSTOM.velouraGroq` · `{"typeVersion": 1}`
- **Configured input** Build Scene Locator Requests [main 0 -> 0], Pause for Groq [main 0 -> 0]
- **Configured output** All Scenes Done? [main 0 -> 0]
- **Expected input** Item context and operation-specific JSON/binary
- **Expected output** Native operation emits transformed items, verification states, or fallback metadata.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Scene Locator Requests, Pause for Groq
- **Actual output** JSON keys _bad_rounds, _done, _limited, _note, _rate_rounds, _tokens, body, choices, chunk_index, created, id, model, object, panels, scene_ids, service_tier, system_fingerprint, usage, usage_breakdown, x_groq · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "operation": "LocateCharactersGroqVision1"
}
```

Native operation and prompt source in `n8n/custom/operations/LocateCharactersGroqVision1.js`.

```js
module.exports = async function ($, $input, $runIndex, sendRequest) {
// ============================================================
// LOCATE CHARACTERS (Groq vision) - "resumable + parallel" version
// Each run makes up to CALLS_PER_RUN Groq calls AT THE SAME TIME, then returns.
// Total run time = the slowest single call (max CALL_TIMEOUT_MS), so the 60 s limit is safe.
// Items marked _limited tell the Wait node that Groq asked us to slow down.
// ============================================================

// ===== SETTINGS =====

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const CALLS_PER_RUN = 2;           // Groq calls made AT ONCE in one run (try 3; use 2 if you see many rate limits; 1 = old behaviour)
const CALL_TIMEOUT_MS = 30000;     // one Groq call may take at most this long (keep below 60 s)
const MAX_RATE_LIMIT_ROUNDS = 12;
const MAX_BAD_ANSWERS = 3;
// =====================

function readAnswer(resp) {
  let text = resp?.choices?.[0]?.message?.content ?? '';
  if (typeof text !== 'string') text = JSON.stringify(text);
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json/gi, '').replace(/```/g, '').trim();
  const s = text.indexOf('{'), e = text.lastIndexOf('}') + 1;
  if (s === -1 || e <= s) return null;
  try { return JSON.parse(text.slice(s, e)); } catch (err) { return null; }
}

function checkAnswer(body, resp) {
  if (resp?.choices?.[0]?.finish_reason === 'length') return { ok: false, why: 'answer was cut off (too long)', moreTokens: true };
  const a = readAnswer(resp);
  if (!a) return { ok: false, why: 'answer is not readable JSON' };
  const imgs = Array.isArray(a.images) ? a.images : [];
  const found = imgs.some((x) => Array.isArray(x.characters) && x.characters.length);
  return found ? { ok: true } : { ok: false, why: 'answer has no characters in it' };
}

// Makes ONE Groq call for ONE item. Returns { json, limited }.
const helpers = this.helpers;
async function processItem(j) {
  const st = { rate: j._rate_rounds || 0, bad: j._bad_rounds || 0, tokens: j._tokens || null };
  const baseBody = j.body;
  if (!baseBody) return { json: { error: { message: 'item has no body' }, _done: true, _note: 'item has no body' }, limited: false };

  const body = JSON.parse(JSON.stringify(baseBody));
  if (st.tokens) body.max_completion_tokens = st.tokens;

  let note = '', result = null, giveUp = false, limited = false;
  try {
    const r = await sendRequest({
      method: 'POST', url: GROQ_URL,
      headers: {  'Content-Type': 'application/json' },
      body, json: true, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: CALL_TIMEOUT_MS,
    });
    const status = r.statusCode, data = r.body;
    if (status >= 200 && status < 300) {
      const chk = checkAnswer(body, data);
      if (chk.ok) result = data;
      else {
        note = chk.why; st.bad++;
        if (chk.moreTokens) st.tokens = Math.min(Math.round((body.max_completion_tokens || 1500) * 1.7), 4000);
      }
    } else {
      const msg = String(data?.error?.message || JSON.stringify(data).slice(0, 300)).slice(0, 220);
      note = `Groq error ${status}: ${msg}`;
      if (status === 401 || status === 403) giveUp = true;
      else if (status === 429 || status >= 500) { st.rate++; limited = true; }
      else st.bad++;
    }
  } catch (e) {
    note = 'request failed: ' + (e.message || String(e)).slice(0, 200);
    st.bad++;
  }

  if (result) return { json: { ...result, _done: true, _note: '', _rate_rounds: st.rate, _bad_rounds: st.bad }, limited };
  if (giveUp || st.rate >= MAX_RATE_LIMIT_ROUNDS || st.bad >= MAX_BAD_ANSWERS)
    return { json: { error: { message: note || 'no answer' }, _done: true, _note: note || 'no answer', _rate_rounds: st.rate, _bad_rounds: st.bad }, limited };
  return { json: { ...j, _done: false, _note: note, _rate_rounds: st.rate, _bad_rounds: st.bad, _tokens: st.tokens }, limited };
}

const items = $input.all();
const results = new Array(items.length);

// pick the first CALLS_PER_RUN unfinished items
const todo = [];
for (let i = 0; i < items.length; i++) {
  const j = items[i].json;
  if (!j._done && todo.length < CALLS_PER_RUN) todo.push(i);
  else results[i] = { json: j, limited: false };
}

// run them at the same time
const done = await Promise.all(todo.map((i) => processItem(items[i].json)));
todo.forEach((i, k) => { results[i] = done[k]; });

const anyLimited = results.some((r) => r.limited);
// _limited tells the Wait node whether Groq asked us to slow down in this run
return results.map((r) => ({ json: { ...r.json, _limited: anyLimited && !r.json._done } }));
};

```

### 61. Locate Speakers (Groq Vision)1

- **Type and execution settings** `CUSTOM.velouraGroq` · `{"typeVersion": 1}`
- **Configured input** Build Speaker Locator Requests [main 0 -> 0]
- **Configured output** Add Bubbles and Captions [main 0 -> 0]
- **Expected input** Item context and operation-specific JSON/binary
- **Expected output** Native operation emits transformed items, verification states, or fallback metadata.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Speaker Locator Requests
- **Actual output** JSON keys _attempts, _note, choices, created, id, model, object, service_tier, system_fingerprint, usage, usage_breakdown, x_groq · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "operation": "LocateSpeakersGroqVision1"
}
```

Native operation and prompt source in `n8n/custom/operations/LocateSpeakersGroqVision1.js`.

```js
module.exports = async function ($, $input, $runIndex, sendRequest) {
// ============================================================
// GROQ VISION CALL WITH RETRY (replaces the HTTP Request node)
// Sends every incoming item's "body" to Groq, ONE AT A TIME, and does not
// move on to the next item until it got a USABLE answer (or ran out of tries).
// If Groq says "rate limit, try again in 8s" it waits exactly that long.
// An answer that is cut off, empty or unreadable also counts as a failure and is retried.
// FIX: the node now stops itself before n8n's code-runner limit (60 s by default).
// ============================================================

// ===== SETTINGS =====

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';  // same URL as in your old HTTP Request node
const MAX_TRIES = 6;                // tries per item
const PAUSE_BETWEEN_ITEMS_MS = 1500; // small pause after every successful item
// How long this node may run in total.
// 50  = safe with n8n's default 60 s runner limit.
// 240 = only use this after you set N8N_RUNNERS_TASK_TIMEOUT=300 on n8n and n8n-sharp-runner.
const MAX_TOTAL_SECONDS = 50;
// =====================

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const startedAt = Date.now();
const elapsed = () => (Date.now() - startedAt) / 1000;
const remainingMs = () => Math.max(0, (MAX_TOTAL_SECONDS - elapsed()) * 1000);

function readAnswer(resp) {
  let text = resp?.choices?.[0]?.message?.content ?? '';
  if (typeof text !== 'string') text = JSON.stringify(text);
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json/gi, '').replace(/```/g, '').trim();
  const s = text.indexOf('{'), e = text.lastIndexOf('}') + 1;
  if (s === -1 || e <= s) return null;
  try { return JSON.parse(text.slice(s, e)); } catch (err) { return null; }
}

// is this answer usable?
function checkAnswer(body, resp) {
  if ((body.max_completion_tokens || 0) <= 50) return { ok: true };            // tiny dummy request: any answer is fine
  if (resp?.choices?.[0]?.finish_reason === 'length') return { ok: false, why: 'answer was cut off (too long)', moreTokens: true };
  const a = readAnswer(resp);
  if (!a) return { ok: false, why: 'answer is not readable JSON' };
  const imgs = Array.isArray(a.images) ? a.images : [];
  const found = imgs.some((x) => (Array.isArray(x.characters) && x.characters.length) || (Array.isArray(x.heads) && x.heads.length))
    || (Array.isArray(a.speakers) && a.speakers.length);
  return found ? { ok: true } : { ok: false, why: 'answer has no characters in it' };
}

// "Please try again in 7.5s" / "1m3.2s" / "250ms"  ->  milliseconds
function waitFromMessage(msg, headers) {
  const ra = Number(headers?.['retry-after']);
  if (Number.isFinite(ra) && ra > 0) return ra * 1000;
  const m = String(msg || '').match(/try again in\s+(?:(\d+(?:\.\d+)?)m(?!s))?\s*(?:(\d+(?:\.\d+)?)s)?\s*(?:(\d+(?:\.\d+)?)ms)?/i);
  if (m && (m[1] || m[2] || m[3])) return (Number(m[1] || 0) * 60 + Number(m[2] || 0)) * 1000 + Number(m[3] || 0);
  return null;
}

const items = $input.all();
const out = [];

for (let i = 0; i < items.length; i++) {
  const baseBody = items[i].json.body;
  if (!baseBody) { out.push({ json: { error: { message: 'item has no body' }, _attempts: 0, _note: 'item has no body' } }); continue; }

  let body = JSON.parse(JSON.stringify(baseBody));
  let result = null, lastNote = '';
  let attempts = 0;

  for (let t = 1; t <= MAX_TRIES; t++) {
    // stop before n8n kills the whole node
    if (remainingMs() < 4000) { lastNote = lastNote || 'time limit reached'; break; }
    attempts = t;
    let wait = null;
    try {
      const r = await sendRequest({
        method: 'POST', url: GROQ_URL,
        headers: {  'Content-Type': 'application/json' },
        body, json: true, returnFullResponse: true, ignoreHttpStatusErrors: true,
        timeout: Math.max(4000, Math.min(90000, remainingMs() - 1000)),
      });
      const status = r.statusCode, data = r.body;
      if (status >= 200 && status < 300) {
        const chk = checkAnswer(body, data);
        if (chk.ok) { result = data; lastNote = ''; break; }
        lastNote = chk.why;
        if (chk.moreTokens) body.max_completion_tokens = Math.min(Math.round((body.max_completion_tokens || 1500) * 1.7), 4000);
        wait = 1500;
      } else {
        const msg = data?.error?.message || JSON.stringify(data).slice(0, 300);
        lastNote = `Groq error ${status}: ${String(msg).slice(0, 220)}`;
        if (status === 401 || status === 403) break;                                   // wrong key: retrying never helps
        if (status === 429 || status >= 500) wait = (waitFromMessage(msg, r.headers) ?? 8000 * t) + 1000;
        else if (t >= 2) break;                                                        // other 4xx: one retry, then stop
        else wait = 1500;
      }
    } catch (e) {
      lastNote = 'request failed: ' + (e.message || String(e)).slice(0, 200);
      wait = 4000 * t;
    }
    if (t < MAX_TRIES) {
      const pause = Math.min(wait ?? 3000, 70000);
      // if the wait is longer than the time we have left, stop instead of being killed
      if (pause >= remainingMs()) { lastNote = lastNote + ' (time limit reached)'; break; }
      await sleep(pause);
    }
  }

  if (result) out.push({ json: { ...result, _attempts: attempts, _note: '' } });
  else out.push({ json: { error: { message: lastNote || 'no answer' }, _attempts: attempts, _note: lastNote || 'no answer' } });

  if (i < items.length - 1) await sleep(Math.min(PAUSE_BETWEEN_ITEMS_MS, remainingMs()));
}

return out;
};

```

### 62. Pause for Groq

- **Type and execution settings** `n8n-nodes-base.wait` · `{"typeVersion": 1.1}`
- **Configured input** All Scenes Done? [main 1 -> 0]
- **Configured output** Locate Characters (Groq Vision)1 [main 0 -> 0]
- **Expected input** Current item stream plus configured duration
- **Expected output** Saved item stream resumes on the main port.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** All Scenes Done?
- **Actual output** JSON keys _bad_rounds, _done, _limited, _note, _rate_rounds, _tokens, body, choices, chunk_index, created, id, model, object, panels, scene_ids, service_tier, system_fingerprint, usage, usage_breakdown, x_groq · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "amount": 10
}
```

### 63. All Scenes Done?

- **Type and execution settings** `n8n-nodes-base.if` · `{"typeVersion": 2.3}`
- **Configured input** Locate Characters (Groq Vision)1 [main 0 -> 0]
- **Configured output** Crop Comic Panels [main 0 -> 0], Pause for Groq [main 1 -> 0]
- **Expected input** Incoming item evaluated by configured conditions
- **Expected output** Original item on true or false output.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Locate Characters (Groq Vision)1
- **Actual output** JSON keys _bad_rounds, _done, _limited, _note, _rate_rounds, _tokens, body, choices, chunk_index, created, id, model, object, panels, scene_ids, service_tier, system_fingerprint, usage, usage_breakdown, x_groq · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "conditions": {
    "options": {
      "caseSensitive": true,
      "leftValue": "",
      "typeValidation": "strict",
      "version": 3
    },
    "conditions": [
      {
        "id": "b8c94412-9b2e-40bb-bdb6-7427b71ba3db",
        "leftValue": "={{ $input.all().every(i => i.json._done === true) }}",
        "rightValue": "",
        "operator": {
          "type": "boolean",
          "operation": "true",
          "singleValue": true
        }
      }
    ],
    "combinator": "and"
  },
  "options": {}
}
```

### 64. Add Opening Pages

- **Type and execution settings** `CUSTOM.velouraGroq` · `{"typeVersion": 1}`
- **Configured input** Generate Adventure Image1 [main 0 -> 0]
- **Configured output** SS Progress: pages ready [main 0 -> 0], Build Opening Audio Requests [main 0 -> 0]
- **Expected input** Item context and operation-specific JSON/binary
- **Expected output** Native operation emits transformed items, verification states, or fallback metadata.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Generate Adventure Image1
- **Actual output** JSON keys characters_shown, image_source, narration_lines, note, page_file, page_kind, page_number, page_title, panel_count, panels, speaker_positions, text_source, theme_hue, wording · binary data · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "operation": "AddOpeningPages"
}
```

Native operation and prompt source in `n8n/custom/operations/AddOpeningPages.js`.

```js
module.exports = async function ($, $input, $runIndex, sendRequest) {
const sharp = require('sharp');

// ============================================================
// ADD OPENING PAGES  (goes after "Generate Adventure Image", which comes after "Add Bubbles and Captions")
// Adds two pages in FRONT of the finished comic:
//   Page 1 = "Meet the Characters"  (re-uses the character reference pictures you already have)
//   Page 2 = "Today's Adventure"    (uses the new adventure image made by the two nodes before this one)
// The existing comic pages are passed through untouched; only their page numbers move by +2.
// The only AI call in this node is ONE small text call for the wording
// (if it fails, simple fallback wording is used, so the pages are always made).
// The page colours are taken from the adventure picture, so every story gets its own look.
// ============================================================

// ===== SETTINGS =====
const USE_AI_TEXT = true; // false = never call Groq, always use the simple fallback wording

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const TEXT_MODEL = 'openai/gpt-oss-20b';
const MAX_CHARACTERS = 3; // how many main characters appear on page 1 (1 to 4)
const SCENE_FOR_PAGE2 = 1; // only used if the new adventure image fails: which scene picture to use instead
const FONT_FAMILY = 'Comic Neue';
const FONT_BOLD_FILE = ''; // leave '' if Comic Neue is already installed in your container
const INK = '#141414';
const HAPPY_YELLOW = '#FFD84D';
const BURST_ORANGE = '#FF8A5B';
// =====================

const PAGE_W = 1600, PAGE_H = 2200, MARGIN = 40;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const errText = (e) => (e && e.message) ? e.message : String(e);
const clean = (s, max) => String(s ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').replace(/^["“'‘\s]+|["”'’\s]+$/g, '').slice(0, max).trim();
const titleCase = (t) => String(t).replace(/\b([a-z])/g, (m) => m.toUpperCase());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const safe = (fn, dflt) => { try { const v = fn(); return v === undefined ? dflt : v; } catch (e) { return dflt; } };

// ---------- colours (all page colours come from one "theme hue") ----------
function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
function hueOf(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < 0.04) return 215; // grey picture: use a friendly blue
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return ((h * 60) + 360) % 360;
}

// ---------- text pictures ----------
async function textImage(text, size, maxWidth, color) {
  const opts = {
    text: `<span foreground="${color || INK}">${esc(text)}</span>`,
    font: `${FONT_FAMILY} Bold ${size}`,
    width: Math.max(40, Math.round(maxWidth)),
    align: 'centre',
    rgba: true,
    spacing: Math.round(size * 0.12),
  };
  if (FONT_BOLD_FILE) opts.fontfile = FONT_BOLD_FILE;
  const raw = await sharp({ text: opts }).png().toBuffer();
  const t = await sharp(raw).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  return { buf: t.data, w: t.info.width, h: t.info.height };
}

// biggest text size (from startSize down) that fits inside maxW x maxH
async function fitBox(text, maxW, maxH, startSize, minSize, color) {
  for (let s = startSize; s >= minSize; s -= 4) {
    const t = await textImage(text, s, maxW, color);
    if (t.h <= maxH && t.w <= maxW + 2) return { ...t, size: s };
  }
  const t = await textImage(text, minSize, maxW, color);
  return { ...t, size: minSize };
}

// ---------- read the story data ----------
const incoming = safe(() => $('Add Bubbles and Captions').all(), []) || [];
if (!incoming.length) throw new Error('ADD OPENING PAGES: no comic pages found in node "Add Bubbles and Captions".');
const adventureItem = $input.first();

const bible = safe(() => $('Validation1').first().json.data.character_bible, []) || [];
if (!Array.isArray(bible) || !bible.length) throw new Error('ADD OPENING PAGES: could not read the Character Bible from node "Validation1" (json.data.character_bible).');
const bibleById = {};
const idByName = {};
bible.forEach((c) => { bibleById[c.character_id] = c; idByName[String(c.name || '').toLowerCase().trim()] = c.character_id; });
const canonId = (raw) => {
  const s = String(raw || '').trim();
  if (bibleById[s]) return s;
  const low = s.toLowerCase();
  return Object.keys(bibleById).find((k) => k.toLowerCase() === low) || idByName[low] || s;
};

// panels (to know who appears most, and what is learned)
const planned = safe(() => $('Panel JSON Validation').first().json, {}) || {};
const panelList = Array.isArray(planned.panels) ? planned.panels : [];
const appearances = {};
panelList.forEach((p) => (p.characters || []).forEach((c) => { const id = canonId(c); appearances[id] = (appearances[id] || 0) + 1; }));
const learningPoints = [...new Set(panelList.map((p) => clean(p.learning_point, 140)).filter(Boolean))].slice(0, 6);

// topic words from the earlier story nodes
function scanForTopic(obj, depth, out) {
  if (!obj || depth > 4 || out.length >= 6) return;
  if (Array.isArray(obj)) { obj.slice(0, 6).forEach((v) => scanForTopic(v, depth + 1, out)); return; }
  if (typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) {
    if (/^(topic|story_title|title|subject|theme|learning_objectives?|educational_topic|lesson)$/i.test(k)) {
      if (typeof v === 'string' && v.trim()) out.push(clean(v, 120));
      else if (Array.isArray(v)) v.slice(0, 3).forEach((x) => { if (typeof x === 'string') out.push(clean(x, 120)); });
    } else if (typeof v === 'object') scanForTopic(v, depth + 1, out);
  }
}
const topicHints = [];
['Validation', 'Input', 'Story Planner', 'Validation2'].forEach((n) => { const j = safe(() => $(n).first().json, null); if (j) scanForTopic(j, 0, topicHints); });
const topic = [...new Set(topicHints)][0] || '';

// the question and answer decided by the story planner
const plannerData = safe(() => $('Validation').first().json.data, {}) || {};
const agentOut = safe(() => $('Story Planner').first().json.output, {}) || {};
const storyQuestion = clean(plannerData.adventure_question || agentOut.adventure_question || '', 120);
const storyAnswer = clean(plannerData.final_answer || agentOut.final_answer || '', 200);

// ---------- character reference pictures ----------
const bibleIds = Object.keys(bibleById);
const refs = {};
const refInfo = [];
async function toBuffer(v) {
  if (!v) return null;
  if (Buffer.isBuffer(v)) return v;
  if (typeof v === 'object') {
    const inner = v.data ?? v.base64 ?? v.image ?? v.b64_json ?? v.url ?? null;
    return inner && inner !== v ? toBuffer.call(this, inner) : null;
  }
  if (typeof v !== 'string') return null;
  const str = v.trim();
  if (/^https?:\/\//i.test(str)) {
    const r = await sendRequest({ method: 'GET', url: str, encoding: 'arraybuffer', returnFullResponse: false, timeout: 15000 });
    return Buffer.from(r);
  }
  const b64 = str.replace(/^data:[^;]+;base64,/i, '');
  const buf = Buffer.from(b64, 'base64');
  return buf.length > 100 ? buf : null;
}
for (const it of (safe(() => $('Prepare Character Images').all(), []) || [])) {
  const id = canonId(it.json?.character_id);
  const b64 = it.binary?.data?.data;
  if (id && bibleById[id] && b64 && !refs[id]) {
    try {
      const buf = Buffer.from(b64, 'base64');
      await sharp(buf).metadata();
      refs[id] = buf;
    } catch (e) {
      refInfo.push(`Prepare Character Images ${id}: not a picture`);
    }
  }
}
refInfo.push('Prepare Character Images: pictures for ' + (Object.keys(refs).join(',') || 'none'));
const mapItems = Object.keys(refs).length ? null : safe(() => $('Build Character Reference Map').all(), null);
if (mapItems) {
  refInfo.push(`Build Character Reference Map: ${mapItems.length} item(s)`);
  for (const it of mapItems) {
    const m = it.json?.character_reference_map;
    refInfo.push(`  json keys: ${Object.keys(it.json || {}).slice(0, 8).join(',')} | map ids: ${m && typeof m === 'object' ? Object.keys(m).join(',') : 'none'}`);
    if (m && typeof m === 'object') {
      for (const [rawId, val] of Object.entries(m)) {
        const id = canonId(rawId);
        if (!bibleById[id] || refs[id]) continue;
        try {
          const buf = await toBuffer.call(this, val);
          if (buf) {
            await sharp(buf).metadata();
            refs[id] = buf;
          } else {
            refInfo.push(`  ${rawId}: value is not a picture (${typeof val})`);
          }
        } catch (e) {
          refInfo.push(`  ${rawId}: could not read picture (${errText(e).slice(0, 80)})`);
        }
      }
    }
  }
}

// who are the main characters?
const ranked = bibleIds
  .map((id, i) => ({ id, n: appearances[id] || 0, i }))
  .sort((a, b) => (b.n - a.n) || (a.i - b.i))
  .map((o) => o.id);
const anyAppears = ranked.some((id) => (appearances[id] || 0) > 0);
const planIds = safe(() => $('Build Adventure Image Request').first().json.main_character_ids, []) || [];
const planned_ok = Array.isArray(planIds) && planIds.length && planIds.every((id) => refs[id]);
const mainIds = planned_ok ? planIds.slice(0, 4) : ranked.filter((id) => refs[id] && (!anyAppears || (appearances[id] || 0) > 0)).slice(0, clamp(MAX_CHARACTERS, 1, 4));
if (!mainIds.length) {
  throw new Error('ADD OPENING PAGES: no character reference pictures found. Looked at: ' + (refInfo.join(' || ') || 'node "Build Character Reference Map" not found') + ' | bible ids: ' + bibleIds.join(','));
}

// the picture for page 2
let pageImage = null, imageNote = '';
try {
  if (adventureItem && adventureItem.binary && adventureItem.binary.data) {
    const raw = await this.helpers.getBinaryDataBuffer(0, 'data');
    const parsed = JSON.parse(raw.toString('utf8'));
    const b64 = parsed?.result?.image;
    if (b64) {
      const buf = Buffer.from(b64, 'base64');
      await sharp(buf).metadata();
      pageImage = buf;
    } else imageNote = 'Cloudflare answer had no image';
  } else imageNote = 'no adventure image arrived' + (adventureItem?.json?.error ? ': ' + clean(JSON.stringify(adventureItem.json.error)).slice(0, 150) : '');
} catch (e) {
  imageNote = 'adventure image could not be read (' + errText(e).slice(0, 100) + ')';
}
let imageSource = 'new adventure image';
if (!pageImage) {
  const sceneItems = (safe(() => $('Verify All Scenes Generated').all(), []) || []).filter((it) => it.binary?.image?.data);
  if (!sceneItems.length) throw new Error('ADD OPENING PAGES: no adventure image and no scene pictures found (' + imageNote + ').');
  pageImage = Buffer.from(sceneItems[clamp(SCENE_FOR_PAGE2, 0, sceneItems.length - 1)].binary.image.data, 'base64');
  imageSource = 'scene picture (fallback)';
}
const sceneBuf = pageImage;

// ---------- wording (one small AI call, with fallback) ----------
function traitsOf(c) {
  const bits = [];
  ['personality', 'personality_traits', 'traits', 'role', 'description', 'speaking_style'].forEach((k) => {
    const v = c[k];
    if (typeof v === 'string' && v.trim()) bits.push(`${k}: ${clean(v, 120)}`);
    else if (Array.isArray(v) && v.length) bits.push(`${k}: ${v.slice(0, 4).map((x) => clean(x, 40)).join(', ')}`);
  });
  return bits.join('; ');
}
const traitList = (c) => {
  const v = c.personality_traits || c.traits;
  const arr = Array.isArray(v) ? v : (typeof v === 'string' ? v.split(/,|;/) : []);
  return arr.map((x) => clean(x, 40).toLowerCase()).filter((x) => x && x.split(' ').length <= 2).slice(0, 3);
};
const firstName = (c, id) => clean(c.name || id, 30);

function fallbackText() {
  const characters = {};
  mainIds.forEach((id) => {
    const c = bibleById[id];
    const role = clean(c.role || '', 30);
    const tr = traitList(c)[0];
    characters[id] = {
      tagline: titleCase(role) || 'Adventure Friend',
      intro: tr ? `Hi, I'm ${firstName(c, id)}! I'm ${/^[aeiou]/.test(tr) ? 'an' : 'a'} ${tr} friend.` : `Hi, I'm ${firstName(c, id)}! Let's go!`,
    };
  });
  return {
    adventure_title: topic || 'A New Discovery',
    hook: storyQuestion ? storyQuestion : topic ? (/^(why|how|what|where|when|who|can|do|does|is|are)\b/i.test(topic) ? topic.replace(/[.?!]*$/, '?') : `What amazing things can we discover about ${topic.replace(/[.?!]+$/, '')}?`) : 'What amazing thing will we discover today?',
    lets_find_out: "Let's find out!",
    characters,
  };
}

async function aiText() {
  const charLines = mainIds.map((id) => `- id "${id}": name ${bibleById[id].name || id}. ${traitsOf(bibleById[id])}. Look: ${clean(bibleById[id].visual_identity_summary || '', 140)}`).join('\n');
  const prompt =
    'You write the wording for the first two pages of a children\'s comic book (readers aged 7 to 11).\n' +
    'Return ONLY a JSON object in exactly this form:\n' +
    '{"adventure_title":"...","hook":"...","lets_find_out":"...","characters":{"<id>":{"tagline":"...","intro":"..."}}}\n' +
    'Rules:\n' +
    '- adventure_title: the topic of the story in 2 to 4 words, like a book title.\n' +
    '- hook: ONE curious question, at most 14 words, simple words. If "The story final answer" is given, the question must be one that this answer answers (never a question about a different detail of the story). Do NOT give the answer. Do NOT retell the story.\n' +
    '- lets_find_out: at most 4 words, an excited invitation like "Let\'s find out!".\n' +
    '- for EVERY character id below: tagline = 2 to 3 words (like "Young Explorer"); intro = the character speaking about THEMSELVES in the first person, at most 10 words, friendly and fun, starting with "I\'m <their name>!" or "Hi, I\'m <their name>!". Only use what is described below; do not invent new facts.\n' +
    `Story hints: ${topicHints.join(' | ') || 'none'}\n` +
    `What the child learns: ${learningPoints.join(' | ') || 'not given'}\n` +
    `The story final answer: ${storyAnswer || 'not given'}\n` +
    `Characters:\n${charLines}`;

  const body = {
    model: TEXT_MODEL,
    temperature: 0.5,
    max_completion_tokens: 900,
    reasoning_effort: 'low',
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: prompt }],
  };
  let lastErr = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const r = await sendRequest({
        method: 'POST',
        url: GROQ_URL,
        headers: {
          
          'Content-Type': 'application/json',
        },
        body,
        json: true,
        returnFullResponse: true,
        ignoreHttpStatusErrors: true,
        timeout: 15000,
      });
      if (r.statusCode >= 200 && r.statusCode < 300) {
        let text = r.body?.choices?.[0]?.message?.content ?? '';
        text = String(text).replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json/gi, '').replace(/```/g, '').trim();
        const s = text.indexOf('{'), e = text.lastIndexOf('}') + 1;
        const j = JSON.parse(text.slice(s, e));
        if (j && j.hook && j.characters) return j;
        lastErr = 'answer was incomplete';
      } else {
        lastErr = `Groq error ${r.statusCode}: ${String(r.body?.error?.message || '').slice(0, 120)}`;
        if (r.statusCode === 401 || r.statusCode === 403) break;
        const m = String(r.body?.error?.message || '').match(/try again in\s+(\d+(?:\.\d+)?)s/i);
        if (attempt === 1) await sleep(Math.min(((m ? Number(m[1]) : 4) + 0.5) * 1000, 8000));
      }
    } catch (e) {
      lastErr = 'request failed: ' + errText(e).slice(0, 120);
    }
  }
  throw new Error(lastErr || 'no answer');
}

// keep an intro short and in the first person
const wordCount = (t) => String(t).split(/\s+/).filter(Boolean).length;
const introOk = (t) => t && wordCount(t) <= 14 && /\b(I|I'm|I’m|my|me|I'll|I’ll)\b/i.test(t);

let words = fallbackText();
let textSource = 'fallback wording';
let textNote = '';
if (USE_AI_TEXT) {
  try {
    const ai = await aiText.call(this);
    const fb = fallbackText();
    words = {
      adventure_title: clean(ai.adventure_title, 40) || fb.adventure_title,
      hook: storyQuestion || clean(ai.hook, 120) || fb.hook,
      lets_find_out: clean(ai.lets_find_out, 24) || fb.lets_find_out,
      characters: {},
    };
    mainIds.forEach((id) => {
      const a = ai.characters?.[id] || ai.characters?.[bibleById[id].name] || {};
      const intro = clean(a.intro, 90);
      words.characters[id] = {
        tagline: clean(a.tagline, 28) || fb.characters[id].tagline,
        intro: introOk(intro) ? intro : fb.characters[id].intro,
      };
    });
    textSource = 'AI wording';
  } catch (e) {
    textNote = 'AI wording failed (' + errText(e) + '), fallback wording used';
  }
} else textNote = 'AI wording switched off or no key, fallback wording used';

// ---------- drawing helpers ----------
const svgOf = (inner, w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w || PAGE_W}" height="${h || PAGE_H}">${inner}</svg>`);

function makeCanvas() {
  const list = []; let pend = '';
  const flush = () => { if (pend) { list.push({ input: svgOf(pend), left: 0, top: 0 }); pend = ''; } };
  return {
    svg(s) { pend += s; },
    img(buf, left, top) { flush(); list.push({ input: buf, left: Math.round(left), top: Math.round(top) }); },
    done() { flush(); return list; },
  };
}

async function coverImage(buf, w, h, position) {
  return sharp(buf).rotate().resize({
    width: Math.round(w),
    height: Math.round(h),
    fit: 'cover',
    position: position || sharp.strategy.attention,
  }).jpeg({ quality: 92 }).toBuffer();
}

async function roundMask(buf, w, h, rx) {
  const m = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${rx}" fill="#fff"/></svg>`);
  return sharp(buf).resize(w, h, { fit: 'cover' }).ensureAlpha().composite([{ input: m, blend: 'dest-in' }]).png().toBuffer();
}

function sparkle(cx, cy, r, fill, op) {
  return `<path d="M${cx},${cy - r} Q${cx},${cy} ${cx + r},${cy} Q${cx},${cy} ${cx},${cy + r} Q${cx},${cy} ${cx - r},${cy} Q${cx},${cy} ${cx},${cy - r}Z" fill="${fill}" opacity="${op}"/>`;
}
function starPts(cx, cy, R, r) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r : R;
    p.push(`${(cx + Math.cos(a) * k).toFixed(1)},${(cy + Math.sin(a) * k).toFixed(1)}`);
  }
  return p.join(' ');
}
const star = (cx, cy, R, fill) => `<polygon points="${starPts(cx, cy, R, R * 0.45)}" fill="${fill}" stroke="${INK}" stroke-width="${Math.max(3, R * 0.14)}" stroke-linejoin="round"/>`;

function background(cv, hue) {
  let s = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hsl(hue, 85, 95)}"/><stop offset="1" stop-color="${hsl(hue + 12, 75, 83)}"/></linearGradient></defs>` +
          `<rect width="${PAGE_W}" height="${PAGE_H}" fill="url(#bg)"/>`;
  for (let y = 0; y < PAGE_H + 80; y += 80) {
    for (let x = ((y / 80) % 2) * 40; x < PAGE_W + 80; x += 80) {
      s += `<circle cx="${x}" cy="${y}" r="6" fill="#fff" opacity="0.45"/>`;
    }
  }
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 26; i++) {
    s += sparkle(Math.round(rnd() * PAGE_W), Math.round(rnd() * PAGE_H), 14 + Math.round(rnd() * 26), i % 3 ? '#fff' : HAPPY_YELLOW, i % 3 ? 0.8 : 0.9);
  }
  cv.svg(s);
}

function ribbonSvg(x, y, w, h, fill, dark) {
  const t = 46, ty0 = y + h * 0.18, ty1 = y + h * 1.0 + 4;
  const tail = (side) => {
    const edge = side < 0 ? x + 36 : x + w - 36, out = side < 0 ? x - t : x + w + t, mid = side < 0 ? x - t + 26 : x + w + t - 26;
    return `<polygon points="${edge},${ty0} ${out},${ty0} ${mid},${(ty0 + ty1) / 2} ${out},${ty1} ${edge},${ty1}" fill="${dark}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  };
  return tail(-1) + tail(1) +
    `<rect x="${x + 8}" y="${y + 9}" width="${w}" height="${h}" rx="18" fill="#000" opacity="0.25"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${fill}" stroke="${INK}" stroke-width="8"/>` +
    `<rect x="${x + 14}" y="${y + 12}" width="${w - 28}" height="${Math.max(8, h * 0.14)}" rx="8" fill="#fff" opacity="0.22"/>`;
}

function bubbleSvg(x, y, w, h, tail) {
  let s = `<rect x="${x + 7}" y="${y + 7}" width="${w}" height="${h}" rx="46" fill="#000" opacity="0.2"/>`;
  let seam = '';
  if (tail) {
    const L = tail.len, b = 34;
    let pts, cover;
    if (tail.side === 'left') {
      const cy = y + tail.at;
      pts = `${x + 4},${cy - b} ${x - L},${cy + L * 0.45} ${x + 4},${cy + b}`;
      cover = `<rect x="${x + 2}" y="${cy - b + 3}" width="14" height="${2 * b - 6}" fill="#fff"/>`;
    } else if (tail.side === 'right') {
      const cy = y + tail.at;
      pts = `${x + w - 4},${cy - b} ${x + w + L},${cy + L * 0.45} ${x + w - 4},${cy + b}`;
      cover = `<rect x="${x + w - 16}" y="${cy - b + 3}" width="14" height="${2 * b - 6}" fill="#fff"/>`;
    } else if (tail.side === 'bottom') {
      const cx = x + tail.at;
      pts = `${cx - b},${y + h - 4} ${cx - L * 0.1},${y + h + L} ${cx + b},${y + h - 4}`;
      cover = `<rect x="${cx - b + 3}" y="${y + h - 16}" width="${2 * b - 6}" height="14" fill="#fff"/>`;
    } else {
      const cx = x + tail.at;
      pts = `${cx - b},${y + 4} ${cx - L * 0.2},${y - L} ${cx + b},${y + 4}`;
      cover = `<rect x="${cx - b + 3}" y="${y + 2}" width="${2 * b - 6}" height="14" fill="#fff"/>`;
    }
    s += `<polygon points="${pts}" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
    seam = cover;
  }
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="46" fill="#fff" stroke="${INK}" stroke-width="7"/>` + seam;
  return s;
}

function burstSvg(cx, cy, rx, ry, spikes, fill) {
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 === 0 ? 1 : 0.8;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const f = (arr, dx) => arr.map(([px, py]) => `${(px + dx).toFixed(1)},${(py + dx).toFixed(1)}`).join(' ');
  const inner = pts.map(([px, py]) => [cx + (px - cx) * 0.86, cy + (py - cy) * 0.86]);
  return `<polygon points="${f(pts, 8)}" fill="#000" opacity="0.25"/>` +
         `<polygon points="${f(pts, 0)}" fill="${fill}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
         `<polygon points="${f(inner, 0)}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 14" stroke-linecap="round" opacity="0.8"/>`;
}

// ---------- character cut-outs ----------
async function makeCutout(buf) {
  try {
    const { data, info } = await sharp(buf).rotate().resize({ width: 640, height: 640, fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height, N = W * H;
    const near = (p, lim) => data[p * 3] >= lim && data[p * 3 + 1] >= lim && data[p * 3 + 2] >= lim;
    const bg = new Uint8Array(N);
    const stack = [];
    const push = (x, y) => { const p = y * W + x; if (!bg[p] && near(p, 228)) { bg[p] = 1; stack.push(p); } };
    for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
    for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
    while (stack.length) {
      const p = stack.pop(), x = p % W, y = (p - x) / W;
      if (x > 0) push(x - 1, y);
      if (x < W - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < H - 1) push(x, y + 1);
    }
    let cnt = 0;
    for (let i = 0; i < N; i++) cnt += bg[i];
    if (cnt < N * 0.12 || cnt > N * 0.93) return null;
    const halo = [];
    for (let p = 0; p < N; p++) {
      if (bg[p] || !near(p, 205)) continue;
      const x = p % W, y = (p - x) / W;
      if ((x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (y > 0 && bg[p - W]) || (y < H - 1 && bg[p + W])) halo.push(p);
    }
    halo.forEach((p) => { bg[p] = 1; });
    const rgb = Buffer.from(data), a = Buffer.alloc(N);
    for (let p = 0; p < N; p++) a[p] = bg[p] ? 0 : 255;
    const soft = await sharp(a, { raw: { width: W, height: H, channels: 1 } }).blur(0.9).extractChannel(0).raw().toBuffer();
    const png = await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).joinChannel(soft, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer();
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let p = 0; p < N; p++) if (soft[p] > 60) {
      const x = p % W, y = (p - x) / W;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 <= x0 || y1 <= y0) return null;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    let sx = 0, sc = 0;
    for (let y = y0; y < y0 + Math.max(4, Math.round(bh * 0.25)); y++) {
      for (let x = x0; x <= x1; x++) if (soft[y * W + x] > 128) { sx += x; sc++; }
    }
    const headCx = (sc ? sx / sc : (x0 + x1) / 2) - x0;
    const buf2 = await sharp(png).extract({ left: x0, top: y0, width: bw, height: bh }).png().toBuffer();
    return { buf: buf2, w: bw, h: bh, headCx };
  } catch (e) { return null; }
}

async function fitCut(cut, boxW, boxH) {
  const s = Math.min(boxW / cut.w, boxH / cut.h);
  const w = Math.max(1, Math.round(cut.w * s)), h = Math.max(1, Math.round(cut.h * s));
  return { buf: await sharp(cut.buf).resize(w, h).png().toBuffer(), w, h };
}

async function makePanel(id, S, hueI, angle) {
  const inner = S - 40;
  const g = `<svg xmlns="http://www.w3.org/2000/svg" width="${inner}" height="${inner}"><defs><radialGradient id="g" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="${hsl(hueI, 90, 95)}"/><stop offset="1" stop-color="${hsl(hueI, 70, 76)}"/></radialGradient></defs><rect width="${inner}" height="${inner}" fill="url(#g)"/>` +
    sparkle(Math.round(inner * 0.14), Math.round(inner * 0.16), 22, '#fff', 0.9) + sparkle(Math.round(inner * 0.86), Math.round(inner * 0.3), 16, '#fff', 0.8) + sparkle(Math.round(inner * 0.8), Math.round(inner * 0.1), 12, HAPPY_YELLOW, 1) + `</svg>`;
  const parts = [];
  const cut = cuts[id];
  if (cut) {
    const f = await fitCut(cut, inner * 0.9, inner * 0.9);
    parts.push({ input: f.buf, left: Math.round((inner - f.w) / 2), top: Math.round(inner - f.h - inner * 0.04) });
  } else {
    parts.push({ input: await coverImage(refs[id], inner, inner, 'centre'), left: 0, top: 0 });
  }
  const innerImg = await sharp(Buffer.from(g)).composite(parts).png().toBuffer();
  const innerRound = await roundMask(innerImg, inner, inner, 34);
  const frame = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect x="4" y="4" width="${S - 8}" height="${S - 8}" rx="48" fill="#fff" stroke="${INK}" stroke-width="7"/></svg>`);
  const ring = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${inner}" height="${inner}"><rect x="2" y="2" width="${inner - 4}" height="${inner - 4}" rx="34" fill="none" stroke="${INK}" stroke-width="4"/></svg>`);
  const flat = await sharp(frame).composite([{ input: innerRound, left: 20, top: 20 }, { input: ring, left: 20, top: 20 }]).png().toBuffer();
  const rot = await sharp(flat).rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer({ resolveWithObject: true });
  const rw = rot.info.width, rh = rot.info.height;
  const mask = await sharp(rot.data).extractChannel(3).raw().toBuffer();
  for (let i = 0; i < mask.length; i++) mask[i] = Math.round(mask[i] * 0.28);
  const shadow = await sharp({ create: { width: rw, height: rh, channels: 3, background: '#000' } }).joinChannel(mask, { raw: { width: rw, height: rh, channels: 1 } }).png().toBuffer();
  return { shadow, pic: rot.data, w: rw, h: rh };
}

async function makeAvatar(id, d, hueI) {
  const inner = d - 28, cut = cuts[id];
  let face;
  if (cut) {
    const side = Math.round(Math.min(cut.h * 0.5, Math.max(cut.w, cut.h * 0.34)));
    const pad = side;
    const ext = await sharp(cut.buf).extend({ left: pad, right: pad, top: 0, bottom: 0, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const left = clamp(Math.round(cut.headCx + pad - side / 2), 0, cut.w + 2 * pad - side);
    face = await sharp(ext).extract({ left, top: 0, width: side, height: Math.min(side, cut.h) }).resize(inner, inner, { fit: 'fill' }).png().toBuffer();
  }
  const bgSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${inner}" height="${inner}"><defs><radialGradient id="a" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${hsl(hueI, 90, 95)}"/><stop offset="1" stop-color="${hsl(hueI, 70, 76)}"/></radialGradient></defs><rect width="${inner}" height="${inner}" fill="url(#a)"/></svg>`);
  let img;
  if (face) img = await sharp(bgSvg).composite([{ input: face, left: 0, top: 0 }]).png().toBuffer();
  else img = await sharp(refs[id]).rotate().resize(inner, inner, { fit: 'cover', position: 'top' }).png().toBuffer();
  return roundMask(img, inner, inner, inner / 2);
}

// ---------- the look of the pages ----------
let themeHue = 215;
try {
  const st = await sharp(sceneBuf).resize(64, 64, { fit: 'cover' }).stats();
  themeHue = Math.round(hueOf(st.channels[0].mean, st.channels[1].mean, st.channels[2].mean));
} catch (e) { /* keep the friendly blue */ }

const DEEP_L = (themeHue > 35 && themeHue < 115) ? 32 : 42;
const ribbonFill = (h) => hsl(h, 72, DEEP_L), ribbonDark = (h) => hsl(h, 70, DEEP_L - 12);
const cuts = {};
for (const id of mainIds) cuts[id] = await makeCutout(refs[id]);

// ---------- PAGE 1: Meet the Characters ----------
async function renderPage1() {
  const cv = makeCanvas();
  background(cv, themeHue);
  const rx0 = 100, ry0 = 56, rw = PAGE_W - 200, rh = 176;
  cv.svg(ribbonSvg(rx0, ry0, rw, rh, ribbonFill(themeHue), ribbonDark(themeHue)));
  const title = await fitBox('MEET THE CHARACTERS', rw - 330, 112, 100, 56, '#FFFFFF');
  cv.svg(star(rx0 + 80, ry0 + rh / 2, 40, HAPPY_YELLOW) + star(rx0 + rw - 80, ry0 + rh / 2, 40, HAPPY_YELLOW));
  cv.img(title.buf, rx0 + (rw - title.w) / 2, ry0 + (rh - title.h) / 2);
  const sub = await fitBox("Your guides for today's adventure!", PAGE_W - 300, 56, 46, 28, hsl(themeHue, 70, 22));
  cv.img(sub.buf, (PAGE_W - sub.w) / 2, ry0 + rh + 30);

  const n = mainIds.length;
  const top0 = ry0 + rh + 30 + sub.h + 44, bottom = PAGE_H - 56, gap = 30;
  const cardW = PAGE_W - 2 * 56;
  const cardH = Math.min(1060, Math.floor((bottom - top0 - gap * (n - 1)) / n));
  const usedH = cardH * n + gap * (n - 1);
  const startY = top0 + Math.max(0, Math.floor((bottom - top0 - usedH) / 2));

  for (let i = 0; i < n; i++) {
    const id = mainIds[i], c = bibleById[id], wd = words.characters[id];
    const hueI = themeHue + [0, 38, -38, 76][i % 4];
    const cy0 = startY + i * (cardH + gap), cx0 = 56;
    cv.svg(`<rect x="${cx0 + 8}" y="${cy0 + 9}" width="${cardW}" height="${cardH}" rx="48" fill="#000" opacity="0.24"/>` +
           `<rect x="${cx0}" y="${cy0}" width="${cardW}" height="${cardH}" rx="48" fill="${hsl(hueI, 90, 96)}" stroke="${INK}" stroke-width="8"/>` +
           sparkle(cx0 + cardW - 70, cy0 + 60, 24, HAPPY_YELLOW, 1) + sparkle(cx0 + 60, cy0 + cardH - 56, 18, hsl(hueI, 80, 70), 0.9));

    const S = Math.min(cardH - 56, n === 1 ? 800 : 640);
    const artLeft = i % 2 === 0;
    const ax = artLeft ? cx0 + 30 : cx0 + cardW - 30 - S, ay = cy0 + Math.round((cardH - S) / 2);
    const panel = await makePanel(id, S, hueI, artLeft ? -3 : 3);
    const px = ax - (panel.w - S) / 2, py = ay - (panel.h - S) / 2;
    cv.img(panel.shadow, px + 10, py + 12);
    cv.img(panel.pic, px, py);

    const tx = artLeft ? ax + S + 56 : cx0 + 40;
    const tw = cardW - S - 30 - 56 - 40;
    const nameT = await fitBox(String(c.name || id).toUpperCase(), tw - 190, 100, 84, 40, '#FFFFFF');
    const nh = nameT.h + 50;
    const tagT = await fitBox(wd.tagline, tw - 120, 56, 42, 26);
    const pillH = tagT.h + 26;
    const chipsT = [];
    for (const t of traitList(c)) {
      const w = clean(t, 16);
      if (w) chipsT.push(await textImage(w.charAt(0).toUpperCase() + w.slice(1), 36, 400));
    }
    const chipW = (t) => t.w + 36 + 48;
    while (chipsT.length && chipsT.reduce((s, t) => s + chipW(t), 0) + 14 * (chipsT.length - 1) > tw) chipsT.pop();
    const chipH = 62;
    const fixedH = nh + 18 + pillH + 18 + (chipsT.length ? chipH + 24 : 6);
    const bhAvail = cardH - 60 - fixedH;
    const introT = await fitBox(wd.intro, tw - 140, bhAvail - 76, 62, 30);
    const bw2 = Math.min(tw, Math.max(introT.w + 120, 340)), bh2 = Math.min(bhAvail, introT.h + 80);
    const blockH = fixedH + bh2;
    let ty = cy0 + Math.max(24, Math.round((cardH - blockH) / 2));

    const lw = nameT.w + 100, lx = tx + Math.round((tw - lw) / 2);
    cv.svg(ribbonSvg(lx, ty, lw, nh, ribbonFill(hueI), ribbonDark(hueI)));
    cv.img(nameT.buf, lx + (lw - nameT.w) / 2, ty + (nh - nameT.h) / 2);
    ty += nh + 18;

    const pw = tagT.w + 80, pxl = tx + Math.round((tw - pw) / 2);
    cv.svg(`<rect x="${pxl + 5}" y="${ty + 6}" width="${pw}" height="${pillH}" rx="${pillH / 2}" fill="#000" opacity="0.22"/><rect x="${pxl}" y="${ty}" width="${pw}" height="${pillH}" rx="${pillH / 2}" fill="${HAPPY_YELLOW}" stroke="${INK}" stroke-width="6"/>`);
    cv.img(tagT.buf, pxl + (pw - tagT.w) / 2, ty + (pillH - tagT.h) / 2);
    ty += pillH + 18;

    if (chipsT.length) {
      const total = chipsT.reduce((s, t) => s + chipW(t), 0) + 14 * (chipsT.length - 1);
      let chx = tx + Math.round((tw - total) / 2);
      for (const t of chipsT) {
        const w = chipW(t);
        cv.svg(`<rect x="${chx}" y="${ty}" width="${w}" height="${chipH}" rx="${chipH / 2}" fill="#fff" stroke="${INK}" stroke-width="5"/>` + star(chx + 34, ty + chipH / 2, 17, HAPPY_YELLOW));
        cv.img(t.buf, chx + 58 + (w - 58 - 18 - t.w) / 2, ty + (chipH - t.h) / 2);
        chx += w + 14;
      }
      ty += chipH + 24;
    } else ty += 6;

    const bx2 = tx + Math.round((tw - bw2) / 2), by2 = ty;
    cv.svg(bubbleSvg(bx2, by2, bw2, bh2, { side: artLeft ? 'left' : 'right', at: Math.min(bh2 * 0.5, bh2 - 50), len: 44 }));
    cv.img(introT.buf, bx2 + (bw2 - introT.w) / 2, by2 + (bh2 - introT.h) / 2);
  }

  const base = await sharp({ create: { width: PAGE_W, height: PAGE_H, channels: 3, background: '#ffffff' } }).png().toBuffer();
  return sharp(base).composite(cv.done()).jpeg({ quality: 92 }).toBuffer();
}

// ---------- PAGE 2: Today's Adventure ----------
async function renderPage2() {
  const cv = makeCanvas();
  background(cv, themeHue);
  const rx0 = 100, ry0 = 56, rw = PAGE_W - 200, rh = 176;
  cv.svg(ribbonSvg(rx0, ry0, rw, rh, ribbonFill(themeHue), ribbonDark(themeHue)));
  const title = await fitBox("TODAY'S ADVENTURE", rw - 330, 120, 108, 56, '#FFFFFF');
  cv.svg(star(rx0 + 80, ry0 + rh / 2, 40, HAPPY_YELLOW) + star(rx0 + rw - 80, ry0 + rh / 2, 40, HAPPY_YELLOW));
  cv.img(title.buf, rx0 + (rw - title.w) / 2, ry0 + (rh - title.h) / 2);

  const ix = 84, iw = PAGE_W - 168, iy = ry0 + rh + 52, ih = 1000;
  cv.svg(`<rect x="${ix - 12 + 9}" y="${iy - 12 + 11}" width="${iw + 24}" height="${ih + 24}" rx="48" fill="#000" opacity="0.25"/><rect x="${ix - 12}" y="${iy - 12}" width="${iw + 24}" height="${ih + 24}" rx="48" fill="#fff" stroke="${INK}" stroke-width="8"/>`);
  const pic = await roundMask(await coverImage(sceneBuf, iw, ih), iw, ih, 34);
  cv.img(pic, ix, iy);
  cv.svg(`<rect x="${ix + 2}" y="${iy + 2}" width="${iw - 4}" height="${ih - 4}" rx="34" fill="none" stroke="${INK}" stroke-width="4"/>` +
         sparkle(ix + 70, iy + 70, 34, '#fff', 0.95) + sparkle(ix + iw - 80, iy + 110, 26, '#fff', 0.9) + sparkle(ix + iw - 150, iy + 60, 16, HAPPY_YELLOW, 1));

  const capT = await fitBox(words.adventure_title, 900, 80, 70, 36, '#FFFFFF');
  const cw = capT.w + 130, ch = capT.h + 44, cx = Math.round((PAGE_W - cw) / 2), cy = iy + ih - 50;
  cv.svg(ribbonSvg(cx, cy, cw, ch, ribbonFill(themeHue + 25), ribbonDark(themeHue + 25)));
  cv.img(capT.buf, cx + (cw - capT.w) / 2, cy + (ch - capT.h) / 2);

  const n = mainIds.length;
  const qx = 90, qw = PAGE_W - 180, qy = cy + ch + 56;
  const qhMax = 1800 - qy;
  const hookT = await fitBox(words.hook, qw - 220, qhMax - 100, 80, 40);
  const hh = Math.min(qhMax, hookT.h + 110);
  const AV = n <= 2 ? 210 : 175, avGap = 16, clusterW = n * AV + (n - 1) * avGap, avX0 = 96;
  const tailAt = avX0 + AV / 2 - qx;
  cv.svg(bubbleSvg(qx, qy, qw, hh, { side: 'bottom', at: tailAt, len: 62 }));
  cv.img(hookT.buf, qx + (qw - hookT.w) / 2 + 20, qy + (hh - hookT.h) / 2);
  const qbT = await textImage('?', 84, 120);
  cv.svg(`<circle cx="${qx + 24 + 6}" cy="${qy + 6}" r="62" fill="#000" opacity="0.25"/><circle cx="${qx + 24}" cy="${qy}" r="62" fill="${HAPPY_YELLOW}" stroke="${INK}" stroke-width="7"/>`);
  cv.img(qbT.buf, qx + 24 - qbT.w / 2, qy - qbT.h / 2);

  const avTop = qy + hh + 66;
  for (let i = 0; i < n; i++) {
    const id = mainIds[i], hueI = themeHue + [0, 38, -38, 76][i % 4];
    const ax = avX0 + i * (AV + avGap);
    cv.svg(`<circle cx="${ax + AV / 2 + 6}" cy="${avTop + AV / 2 + 7}" r="${AV / 2}" fill="#000" opacity="0.25"/><circle cx="${ax + AV / 2}" cy="${avTop + AV / 2}" r="${AV / 2 - 2}" fill="#fff" stroke="${INK}" stroke-width="7"/>`);
    cv.img(await makeAvatar(id, AV, hueI), ax + 14, avTop + 14);
    cv.svg(`<circle cx="${ax + AV / 2}" cy="${avTop + AV / 2}" r="${AV / 2 - 14}" fill="none" stroke="${INK}" stroke-width="4"/>`);
    const nm = await fitBox(String(bibleById[id].name || id), AV + avGap, 44, 38, 22, hsl(themeHue, 70, 22));
    cv.img(nm.buf, ax + (AV - nm.w) / 2, avTop + AV + 10);
  }

  const bAvail = PAGE_H - 50 - avTop;
  const brx = Math.min(470, (PAGE_W - 60 - (avX0 + clusterW + 40)) / 2), bry = Math.min(165, bAvail / 2 - 6);
  const bcx = PAGE_W - 60 - brx, bcy = avTop + bAvail / 2 - 4;
  cv.svg(burstSvg(bcx, bcy, brx, bry, 14, BURST_ORANGE));
  const goT = await fitBox(words.lets_find_out.toUpperCase(), brx * 1.45, bry * 1.1, 84, 36);
  cv.img(goT.buf, bcx - goT.w / 2, bcy - goT.h / 2);

  const base = await sharp({ create: { width: PAGE_W, height: PAGE_H, channels: 3, background: '#ffffff' } }).png().toBuffer();
  return sharp(base).composite(cv.done()).jpeg({ quality: 92 }).toBuffer();
}

// ---------- build the result: 2 new pages + the untouched comic ----------
let page1, page2;
try {
  page1 = await renderPage1();
} catch (e) {
  throw new Error('ADD OPENING PAGES (page 1): ' + errText(e));
}
try {
  page2 = await renderPage2();
} catch (e) {
  throw new Error('ADD OPENING PAGES (page 2): ' + errText(e));
}

const out = [];
out.push({
  json: {
    page_number: 1,
    page_file: 'page_1.jpg',
    page_kind: 'meet_the_characters',
    characters_shown: mainIds,
    text_source: textSource,
    note: textNote,
    wording: words,
    theme_hue: themeHue,
    narration_lines: mainIds.map((id) => ({
      speaker_id: id,
      speaker_name: bibleById[id].name || id,
      text: words.characters[id].intro,
    })),
  },
  binary: { data: await this.helpers.prepareBinaryData(page1, 'page_1.jpg', 'image/jpeg') },
});
out.push({
  json: {
    page_number: 2,
    page_file: 'page_2.jpg',
    page_kind: 'todays_adventure',
    text_source: textSource,
    image_source: imageSource,
    note: [textNote, imageNote].filter(Boolean).join(' | '),
    narration_lines: [{
      speaker_id: 'narrator',
      speaker_name: 'Narrator',
      text: `${words.hook} ${words.lets_find_out}`,
    }],
  },
  binary: { data: await this.helpers.prepareBinaryData(page2, 'page_2.jpg', 'image/jpeg') },
});
incoming.forEach((it, idx) => {
  const oldNo = Number(it.json?.page_number) || idx + 1;
  const newNo = oldNo + 2;
  const name = `page_${newNo}.jpg`;
  const binary = { ...(it.binary || {}) };
  if (binary.data) binary.data = { ...binary.data, fileName: name };
  out.push({ json: { ...it.json, page_number: newNo, page_file: name, page_kind: 'comic' }, binary });
});
return out;
};

```

### 65. Build Adventure Image Request1

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Add Bubbles and Captions [main 0 -> 0]
- **Configured output** Generate Adventure Image1 [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Add Bubbles and Captions
- **Actual output** JSON keys characters, location, main_character_ids, reference_image_count, scene_id, scene_number, scene_prompt, scene_prompt_length, title, topic · binary input_image_0, input_image_1, input_image_2 · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "const sharp = require('sharp');\n\n// ============================================================\n// BUILD ADVENTURE IMAGE REQUEST  (fixed version)\n// Prepares ONE extra Cloudflare image for page 2 (\"Today's Adventure\").\n// DYNAMIC: lighting/setting/mood come from the story itself (planner fields, scene fields, or what the scenes already use).\n// FIXES: (1) no character picture is repeated any more (a repeated picture made Flux draw\n//            the same character twice and drop the other one),\n//        (2) spare reference slots get an EMPTY sky-and-hills backdrop (no characters) that matches the story's lighting,\n//        (3) every character is named left to right and must look different,\n//        (4) the prompt is shortened step by step and is never cut off in the middle.\n// Goes right AFTER \"Add Bubbles and Captions\" and BEFORE \"Generate Adventure Image\".\n// ============================================================\n\n// ===== SETTINGS =====\nconst MAX_CHARACTERS = 3;          // max 3 (the HTTP node sends 3 reference slots)\nconst REF_SLOTS = 3;               // number of input_image_N fields in \"Generate Adventure Image\"\nconst MAX_DIMENSION = 512;         // Cloudflare needs reference images smaller than 512x512\nconst MAX_PROMPT_LENGTH = 800;\nconst STYLE = \"Children's storybook illustration, clean 2D flat cartoon, soft pastel colors, NOT photorealistic, NOT 3D\";\nconst QUALITY = \"Full bodies visible, soft shadows, no text, no extra objects, one cohesive scene\";\nconst USE_SCENE_LOCATION = false;\nconst EMOTION = 'smiling, curious and amazed (never worried or scared)';  // fixed positive mood for a title card; planner field adventure_emotion overrides it\n// =====================\n\nconst clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));\nconst safe = (fn, dflt) => { try { const v = fn(); return v === undefined ? dflt : v; } catch (e) { return dflt; } };\nconst clean = (t) => String(t ?? '').replace(/\\s+/g, ' ').trim().replace(/[.\\s]+$/, '');\nconst DANGLING = new Set(['the','a','an','and','or','of','with','to','in','on','at','across','by','for','from','into','over','under','near','while','as','that','which','his','her','their','its']);\nfunction clip(text, max) {\n  const t = clean(text);\n  if (t.length <= max) return t;\n  const cut = t.slice(0, max);\n  const lastComma = cut.lastIndexOf(',');\n  let result;\n  if (lastComma > max * 0.4) result = cut.slice(0, lastComma);\n  else { const sp = cut.lastIndexOf(' '); result = sp > max * 0.4 ? cut.slice(0, sp) : cut; }\n  const words = result.replace(/[.,;:\\s]+$/, '').split(' ');\n  while (words.length > 1 && DANGLING.has(words[words.length - 1].toLowerCase())) words.pop();\n  return words.join(' ').replace(/[.,;:\\s]+$/, '');\n}\nfunction shortShape(text, max) {\n  const t = clean(text);\n  if (!t) return '';\n  return clip(t.split(/,| with | and | that | who | which |;/i)[0].trim(), max);\n}\n\n// ---------- story data ----------\nconst bible = safe(() => $('Validation1').first().json.data.character_bible, []) || [];\nif (!Array.isArray(bible) || !bible.length) throw new Error('BUILD ADVENTURE IMAGE REQUEST: could not read the Character Bible from node \"Validation1\" (json.data.character_bible).');\nconst bibleById = {}, idByName = {};\nbible.forEach((c) => { bibleById[c.character_id] = c; idByName[String(c.name || '').toLowerCase().trim()] = c.character_id; });\nconst canonId = (raw) => {\n  const s = String(raw || '').trim();\n  if (bibleById[s]) return s;\n  const low = s.toLowerCase();\n  return Object.keys(bibleById).find((k) => k.toLowerCase() === low) || idByName[low] || s;\n};\nconst bibleIds = Object.keys(bibleById);\n\nconst planned = safe(() => $('Panel JSON Validation').first().json, {}) || {};\nconst panelList = Array.isArray(planned.panels) ? planned.panels : [];\nconst appearances = {};\npanelList.forEach((p) => (p.characters || []).forEach((c) => { const id = canonId(c); appearances[id] = (appearances[id] || 0) + 1; }));\n\nconst scenes = safe(() => $('Build Scene Reference + Prompt').all().map((i) => i.json), []) || [];\n\nfunction scanForTopic(obj, depth, out) {\n  if (!obj || depth > 4 || out.length >= 6) return;\n  if (Array.isArray(obj)) { obj.slice(0, 6).forEach((v) => scanForTopic(v, depth + 1, out)); return; }\n  if (typeof obj !== 'object') return;\n  for (const [k, v] of Object.entries(obj)) {\n    if (/^(topic|story_title|title|subject|theme|learning_objectives?|educational_topic|lesson)$/i.test(k)) {\n      if (typeof v === 'string' && v.trim()) out.push(clean(v));\n      else if (Array.isArray(v)) v.slice(0, 3).forEach((x) => { if (typeof x === 'string') out.push(clean(x)); });\n    } else if (typeof v === 'object') scanForTopic(v, depth + 1, out);\n  }\n}\nconst topicHints = [];\n['Validation', 'Input', 'Story Planner', 'Validation2'].forEach((n) => { const j = safe(() => $(n).first().json, null); if (j) scanForTopic(j, 0, topicHints); });\nconst topic = topicHints[0] || '';\n\n// ---------- the character reference pictures ----------\nconst refBuf = {};\nfor (const it of (safe(() => $('Prepare Character Images').all(), []) || [])) {\n  const id = canonId(it.json?.character_id);\n  const b64 = it.binary?.data?.data;\n  if (id && bibleById[id] && b64 && !refBuf[id]) refBuf[id] = Buffer.from(b64, 'base64');\n}\nif (!Object.keys(refBuf).length) throw new Error('BUILD ADVENTURE IMAGE REQUEST: no character reference pictures found in node \"Prepare Character Images\" (needs json.character_id and binary.data).');\n\n// ---------- the main characters ----------\nconst ranked = bibleIds.map((id, i) => ({ id, n: appearances[id] || 0, i })).sort((a, b) => (b.n - a.n) || (a.i - b.i)).map((o) => o.id);\nconst anyAppears = ranked.some((id) => (appearances[id] || 0) > 0);\nconst mainIds = ranked.filter((id) => refBuf[id] && (!anyAppears || (appearances[id] || 0) > 0)).slice(0, clamp(MAX_CHARACTERS, 1, REF_SLOTS));\nif (!mainIds.length) throw new Error('BUILD ADVENTURE IMAGE REQUEST: no main character has a reference picture. Bible ids: ' + bibleIds.join(',') + ' | pictures for: ' + Object.keys(refBuf).join(','));\nconst n = mainIds.length;\n\n// ---------- empty backdrop (no characters) used to fill spare reference slots: sky + hills that match the story's lighting ----------\nfunction backdropSvg(light, S) {\n  const L = String(light || '').toLowerCase();\n  const kind = /night|star|moon/.test(L) ? 'night' : /sunset|dusk|twilight|evening/.test(L) ? 'sunset' : /sunrise|dawn|morning/.test(L) ? 'sunrise' : /day|sunny|noon|afternoon|blue sky/.test(L) ? 'day' : 'soft';\n  const P = {\n    night:   { sky: ['#18235a', '#3a4a92', '#7a82c4'], hill1: '#2b5a55', hill2: '#3d7a62', stars: true },\n    sunset:  { sky: ['#4f5aa8', '#d98fb0', '#f7c78f'], hill1: '#5d5a86', hill2: '#4b7a62', stars: true },\n    sunrise: { sky: ['#8fa8e0', '#f4c0b4', '#fbe3a8'], hill1: '#5f8f6c', hill2: '#7aa86f', stars: false },\n    day:     { sky: ['#6fbfee', '#a9dcf5', '#d8f0fa'], hill1: '#6fb865', hill2: '#58a458', stars: false, clouds: true },\n    soft:    { sky: ['#8e9ad0', '#e3b9d4', '#f1dcc0'], hill1: '#8fbf8f', hill2: '#7db07d', stars: false },\n  }[kind];\n  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;\n  let extra = '';\n  if (P.stars) for (let i = 0; i < 55; i++) extra += `<circle cx=\"${(rnd() * S).toFixed(0)}\" cy=\"${(rnd() * S * 0.55).toFixed(0)}\" r=\"${(0.8 + rnd() * 1.6).toFixed(1)}\" fill=\"#fff\" opacity=\"${(0.5 + rnd() * 0.5).toFixed(2)}\"/>`;\n  if (P.clouds) extra += `<ellipse cx=\"${S * 0.25}\" cy=\"${S * 0.2}\" rx=\"${S * 0.14}\" ry=\"${S * 0.05}\" fill=\"#fff\" opacity=\"0.9\"/><ellipse cx=\"${S * 0.7}\" cy=\"${S * 0.12}\" rx=\"${S * 0.16}\" ry=\"${S * 0.05}\" fill=\"#fff\" opacity=\"0.9\"/>`;\n  return `<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"${S}\" height=\"${S}\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"${P.sky[0]}\"/><stop offset=\"0.6\" stop-color=\"${P.sky[1]}\"/><stop offset=\"1\" stop-color=\"${P.sky[2]}\"/></linearGradient></defs><rect width=\"100%\" height=\"100%\" fill=\"url(#g)\"/>${extra}<ellipse cx=\"${S * 0.2}\" cy=\"${S * 0.95}\" rx=\"${S * 0.6}\" ry=\"${S * 0.28}\" fill=\"${P.hill1}\"/><ellipse cx=\"${S * 0.85}\" cy=\"${S * 1.0}\" rx=\"${S * 0.7}\" ry=\"${S * 0.25}\" fill=\"${P.hill2}\"/></svg>`;\n}\n\nconst sceneIdx = scenes.length ? Math.floor(scenes.length / 2) : -1;\nconst midScene = sceneIdx >= 0 ? scenes[sceneIdx] : {};\nconst location = clean(midScene.location) || clean(scenes[0]?.location) || 'the story world';\nconst mystery = topic || clean(midScene.educational_concept) || '';\n\n// ---------- DYNAMIC lighting / setting: read from THIS story, nothing is hardcoded to one topic ----------\n// Priority: planner fields (adventure_setting / adventure_lighting / adventure_emotion), then scene fields (time_of_day / lighting),\n// then the lighting that most story scenes already use (found by scanning their prompts).\nconst LIGHT_CLASSES = [\n  ['night time, starry night sky', /\\b(night|nighttime|moonlit|moonlight|starry|midnight)\\b/i],\n  ['sunset, warm dusk sky', /\\b(sunset|dusk|twilight|golden hour|evening)\\b/i],\n  ['sunrise, soft morning light', /\\b(sunrise|dawn|early morning|morning light)\\b/i],\n  ['bright sunny daytime', /\\b(daytime|sunny|midday|bright day|blue sky|afternoon)\\b/i],\n];\nfunction detectLighting() {\n  const explicit = clean(planned.adventure_lighting) || clean(midScene.time_of_day) || clean(midScene.lighting) || clean(scenes[0]?.time_of_day) || clean(scenes[0]?.lighting);\n  if (explicit) return explicit;\n  if (!scenes.length) return '';\n  let best = '', bestCount = 0;\n  for (const [label, re] of LIGHT_CLASSES) {\n    const count = scenes.filter((sc) => re.test(String(sc.scene_prompt || '') + ' ' + String(sc.location || '') + ' ' + String(sc.title || ''))).length;\n    if (count > bestCount) { best = label; bestCount = count; }\n  }\n  return bestCount >= Math.ceil(scenes.length / 2) ? best : '';\n}\nconst lighting = detectLighting();\nconst emotion = clean(planned.adventure_emotion) || EMOTION;\nconst plannedSetting = clean(planned.adventure_setting);\n\n// ---------- reference slots: each character ONCE, spare slots = empty backdrop (no characters) ----------\nconst binary = {};\nfor (let i = 0; i < REF_SLOTS; i++) {\n  let buf;\n  if (i < n) {\n    buf = await sharp(refBuf[mainIds[i]]).resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true }).jpeg().toBuffer();\n  } else {\n    const svg = backdropSvg(lighting, MAX_DIMENSION);\n    buf = await sharp(Buffer.from(svg)).jpeg().toBuffer();\n  }\n  binary[`input_image_${i}`] = { data: buf.toString('base64'), mimeType: 'image/jpeg', fileName: `adventure_ref_${i}.jpg` };\n}\n\n// ---------- the prompt ----------\nconst ORDER = ['left', 'middle', 'right'];\nconst cast = mainIds.map((id, i) => {\n  const c = bibleById[id];\n  const shape = shortShape(c.visual_traits?.body_shape, n >= 3 ? 25 : 35);\n  const label = clip(c.name || id, 24);\n  return `${label} (image ${i}${n > 1 ? ', ' + (n === 2 ? ['left', 'right'][i] : ORDER[i]) : ''}${shape ? ', ' + shape : ''})`;\n}).join('; ');\nconst identity = (n === 1\n  ? `Exactly 1 character, matching its reference image: ${cast}`\n  : `Exactly ${n} different-looking characters standing side by side, each appearing once, every one clearly visible and matching only its own reference image: ${cast}`) +\n  (n < REF_SLOTS ? (REF_SLOTS - n === 1 ? `. Reference image ${n} is only the empty background (sky and hills, no characters): use it as the backdrop` : `. Reference images ${n} to ${REF_SLOTS - 1} are only the empty background (sky and hills, no characters): use them as the backdrop`) : '');\n\nconst CAMERA_LONG = `Wide cinematic title-card illustration, low camera angle, ${n === 1 ? 'the character stands' : 'the characters stand together'} in the lower part of the frame, ${emotion}, looking ahead with excitement`;\nconst CAMERA_SHORT = `Wide title-card illustration, ${n === 1 ? 'the character stands' : 'the characters stand together'} in the lower part of the frame, ${emotion}`;\nfunction build(locMax, mysteryMax, camera, withQuality) {\n  return [\n    STYLE,\n    identity,\n    camera,\n    USE_SCENE_LOCATION ? `Set at ${clip(location, locMax)}` : `Set in ${plannedSetting ? clip(plannedSetting, 80) : 'a wide, open place that fits the story topic'}${lighting ? ', ' + clip(lighting, 50) : ''}`,\n    mystery ? `The story topic: ${clip(mystery, mysteryMax)}` : '',\n    withQuality ? QUALITY : '',\n  ].filter(Boolean).join('. ');\n}\nlet prompt = build(90, 120, CAMERA_LONG, true);\nconst steps = [[60, 80, CAMERA_LONG, true], [40, 50, CAMERA_SHORT, true], [30, 30, CAMERA_SHORT, false]];\nfor (const s of steps) { if (prompt.length <= MAX_PROMPT_LENGTH) break; prompt = build(...s); }\nif (prompt.length > MAX_PROMPT_LENGTH) prompt = prompt.slice(0, MAX_PROMPT_LENGTH).replace(/[.,;:\\s]+$/, '');\n\nreturn [{\n  json: {\n    scene_id: 'adventure_teaser',\n    scene_number: 0,\n    title: topic || 'Adventure',\n    location,\n    characters: mainIds,\n    main_character_ids: mainIds,\n    topic,\n    scene_prompt: prompt,\n    scene_prompt_length: prompt.length,\n    reference_image_count: REF_SLOTS,\n  },\n  binary,\n}];"
}
```

### 66. Generate Adventure Image1

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "maxTries": 2, "waitBetweenTries": 3000, "onError": "continueRegularOutput"}`
- **Configured input** Build Adventure Image Request1 [main 0 -> 0]
- **Configured output** Add Opening Pages [main 0 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Adventure Image Request1
- **Actual output** JSON keys characters, location, main_character_ids, reference_image_count, scene_id, scene_number, scene_prompt, scene_prompt_length, title, topic · binary data, input_image_0, input_image_1, input_image_2 · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "https://api.cloudflare.com/client/v4/accounts/[redacted]/ai/run/@cf/black-forest-labs/flux-2-klein-4b",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth",
  "sendBody": true,
  "contentType": "multipart-form-data",
  "bodyParameters": {
    "parameters": [
      {
        "name": "=prompt",
        "value": "={{ $json.scene_prompt }}"
      },
      {
        "name": "width",
        "value": "1024"
      },
      {
        "name": "height",
        "value": "704"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_0",
        "inputDataFieldName": "input_image_0"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_1",
        "inputDataFieldName": "input_image_1"
      },
      {
        "parameterType": "formBinaryData",
        "name": "input_image_2",
        "inputDataFieldName": "input_image_2"
      }
    ]
  },
  "options": {
    "batching": {
      "batch": {
        "batchSize": 1,
        "batchInterval": 2000
      }
    },
    "response": {
      "response": {
        "responseFormat": "file"
      }
    },
    "timeout": 80000
  }
}
```

### 67. Story QA Check

- **Type and execution settings** `CUSTOM.velouraGroq` · `{"typeVersion": 1}`
- **Configured input** Panel JSON Validation [main 0 -> 0]
- **Configured output** If1 [main 0 -> 0]
- **Expected input** Item context and operation-specific JSON/binary
- **Expected output** Native operation emits transformed items, verification states, or fallback metadata.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Panel JSON Validation
- **Actual output** JSON keys _story_qa, attempt, auto_fixes, error, issues, outcome, pages, panels, previous_pages, previous_panels, repair_note, scene_contexts, waitSeconds · binary none recorded · executions 1295, 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "operation": "StoryQACheck"
}
```

Native operation and prompt source in `n8n/custom/operations/StoryQACheck.js`.

```js
module.exports = async function ($, $input, $runIndex, sendRequest) {
// ============================================================
// STORY QA CHECK  (works for ANY topic - nothing is specific to one story)
// Put it right AFTER "Panel JSON Validation" (or any node that still has the planned panels).
// Every item passes through unchanged and gets a "_story_qa" report.
// The ONLY things that stop the node: a wrong Groq key (401/403) or a model that does not exist (404).
//   1) repeat check (no AI): finds captions/bubbles that say almost the same thing
//   2) AI check (one Groq call): reads the LOCKED SCENES and the comic lines: false facts, contradictions,
//      unanswered questions, repeated facts.
//      Mistakes in the locked scene text are listed in scene_text_problems (needs_scene_fix = true):
//      the comic loop cannot fix those, they must be fixed upstream.
// ============================================================

// ===== SETTINGS =====

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';       // the same model your comic planner uses, so it exists on your Groq account
const USE_AI_CHECK = true;                 // false = only the free repeat check
const SIMILARITY = 0.7;                    // 0-1, higher = only flag near-identical lines
const TIMEOUT_MS = 30000;
const MAX_RETRIES = 2;                     // after this many loop-backs the check passes anyway, so the workflow can never loop forever
// =====================

const safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };
const clean = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

// ---- collect every readable story sentence from the planned panels (any field names) ----
const planned = safe(() => $('Panel JSON Validation').first().json, {}) || {};
const texts = [];
(function walk(o, path, depth) {
  if (depth > 6 || o == null) return;
  if (Array.isArray(o)) return o.forEach((v, i) => walk(v, path, depth + 1));
  if (typeof o === 'object') return Object.entries(o).forEach(([k, v]) => walk(v, k, depth + 1));
  if (typeof o === 'string' && /caption|bubble|dialog|speech|narrat|text|line|fact|concept|explain/i.test(path)) {
    const t = clean(o); if (t.split(' ').length >= 3 && t.split(' ').length <= 40) texts.push(t);
  }
})(planned.panels || planned, 'root', 0);

// ---- the LOCKED SCENE texts (the pictures are drawn from these, so a wrong fact here ends up in the pictures) ----
const sceneLines = [];
const objectives = new Set();
for (const sc of (Array.isArray(planned.scene_contexts) ? planned.scene_contexts : [])) {
  const n = sc.scene_number ?? '?';
  const parts = [];
  if (sc.story_action) parts.push('action: ' + clean(sc.story_action));
  if (sc.visual_description) parts.push('picture: ' + clean(sc.visual_description));
  if (sc.narrator_story) parts.push('narration: ' + clean(sc.narrator_story));
  if (sc.continuity?.sets_up_next) parts.push('next: ' + clean(sc.continuity.sets_up_next));
  if (parts.length) sceneLines.push(`Scene ${n} (${clean(sc.title)}): ` + parts.join(' | '));
  if (sc.learning_objective) objectives.add(clean(sc.learning_objective));
}

// ---- topic / question (generic scan, same idea as the adventure node) ----
let topic = '';
(function scan(o, d) {
  if (topic || !o || d > 4 || typeof o !== 'object') return;
  for (const [k, v] of Object.entries(o)) {
    if (/^(topic|story_title|title|subject|theme|question|big_question)$/i.test(k) && typeof v === 'string' && v.trim()) { topic = clean(v); return; }
    if (typeof v === 'object') scan(v, d + 1);
  }
})({ a: safe(() => $('Validation').first().json, {}), b: planned }, 0);

// ---- the adventure question shown to the child, and the answer the story is supposed to give ----
const plannerData = safe(() => $('Validation').first().json.data, {}) || {};
const agentOut = safe(() => $('Story Planner').first().json.output, {}) || {};
const adventureQuestion = clean(plannerData.adventure_question || agentOut.adventure_question || '');
const finalAnswer = clean(plannerData.final_answer || agentOut.final_answer || '');

// ---- 1) repeat check (no AI) ----
const STOP = new Set('the a an and or of to in on at is are was were it its this that with for from as by be they their them he she his her you your we our i'.split(' '));
const words = (t) => new Set(t.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)));
const uniq = [...new Set(texts)];
const repeats = [];
for (let i = 0; i < uniq.length; i++) for (let j = i + 1; j < uniq.length; j++) {
  const a = words(uniq[i]), b = words(uniq[j]);
  if (a.size < 3 || b.size < 3) continue;
  let inter = 0; a.forEach((w) => { if (b.has(w)) inter++; });
  const sim = inter / Math.min(a.size, b.size);
  if (sim >= SIMILARITY) repeats.push([uniq[i], uniq[j]]);
}

// ---- 2) AI check ----
let ai = null, aiError = '';
if (USE_AI_CHECK && uniq.length) {
  try {
    const r = await sendRequest({
      method: 'POST', url: GROQ_URL, json: true, timeout: TIMEOUT_MS, returnFullResponse: true, ignoreHttpStatusErrors: true,
      headers: {  'Content-Type': 'application/json' },
      body: {
        model: MODEL, temperature: 0, max_completion_tokens: 2500, reasoning_effort: 'low',
        messages: [
          { role: 'system', content: 'You are a strict fact-checker and editor of short educational comics for children aged 7-11. Reply with ONE JSON object only, no other text.' },
          { role: 'user', content: `Story topic: "${topic || 'unknown'}"\nAdventure question shown to the child: "${adventureQuestion || 'none'}"\nThe answer the story must give: "${finalAnswer || 'none'}"\nLearning goals: ${[...objectives].join(' / ') || 'unknown'}\n\nLOCKED SCENES (these texts were used to draw the pictures):\n${sceneLines.join('\n') || '(none)'}\n\nCOMIC LINES (captions and speech bubbles, in order):\n${uniq.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\nCheck carefully:\n- Is every statement TRUE according to real science and common knowledge, in the scenes AND in the comic lines? A child must never learn something false (for example the wrong item in the wrong recycling bin).\n- Do any two lines contradict each other, or does a scene contradict the comic?\n- Is every question asked by a character answered later?\n- Does the story clearly answer the adventure question in words (in the comic lines), and give the intended answer? Does it state the facts needed for the learning goals (not only show them)?\n- Is the same fact told twice?\n\nReturn JSON: {"answers_the_question": true|false, "missing": "what the story never states (empty if fine)", "unanswered_questions": ["..."], "repeated_facts": ["..."], "factual_problems": ["start each with 'scene N:' if the mistake is in the locked scene text, or 'comic:' if it is only in the comic lines; then say what is wrong and the correct fact"], "contradictions": ["..."], "verdict": "pass"|"needs_fix"}` },
        ],
      },
    });
    if (r.statusCode >= 200 && r.statusCode < 300) {
      let c = String(r.body?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '');
      const s = c.indexOf('{'), e = c.lastIndexOf('}') + 1;
      ai = JSON.parse(c.slice(s, e));
    } else if (r.statusCode === 401 || r.statusCode === 403) {
      throw new Error('STORY QA CHECK: Groq rejected the API key (HTTP ' + r.statusCode + '). Check the selected Groq credential. (The check cannot run without it, so the node stops here on purpose.)');
    } else if (r.statusCode === 404) {
      throw new Error('STORY QA CHECK: Groq says the model "' + MODEL + '" was not found (HTTP 404). Change MODEL at the top of this node to a model your Groq account can use. (The check cannot run without it, so the node stops here on purpose.)');
    } else aiError = `Groq ${r.statusCode}: ` + String(r.body?.error?.message || '').slice(0, 120);
  } catch (e) {
    if (String(e.message || '').startsWith('STORY QA CHECK')) throw e;   // bad key / model: stop loudly
    aiError = String(e.message || e).slice(0, 150);
  }
}

const problems = [];
const sceneProblems = [];      // mistakes inside the LOCKED scene text: the comic loop cannot fix these, they must be fixed upstream
if (repeats.length) problems.push(`${repeats.length} repeated line pair(s)`);
if (ai && ai.answers_the_question === false) problems.push('story does not state its answer clearly: ' + clean(ai.missing));
if (ai && Array.isArray(ai.factual_problems)) {
  for (const f of ai.factual_problems) {
    const t = clean(typeof f === 'string' ? f : JSON.stringify(f));
    if (/^scene\s*\d+/i.test(t)) sceneProblems.push(t); else problems.push('facts: ' + t);
  }
}
if (ai && Array.isArray(ai.unanswered_questions) && ai.unanswered_questions.length) problems.push('unanswered questions: ' + ai.unanswered_questions.join(' | '));
if (ai && Array.isArray(ai.contradictions) && ai.contradictions.length) problems.push('contradictions: ' + ai.contradictions.join(' | '));
if (ai && Array.isArray(ai.repeated_facts) && ai.repeated_facts.length) problems.push('repeated facts: ' + ai.repeated_facts.join(' | '));

const report = { ok: problems.length === 0, topic, lines_checked: uniq.length, scenes_checked: sceneLines.length, problems, scene_text_problems: sceneProblems, needs_scene_fix: sceneProblems.length > 0, repeated_lines: repeats, ai_checked: !!ai, ai_error: aiError, attempt: $runIndex };
if (!report.ok && $runIndex >= MAX_RETRIES) { report.ok = true; report.forced_pass = true; }   // give up retrying: use the best version we have
const items = $input.all();
if (!items.length) return [{ json: { _story_qa: report } }];
return items.map((it) => ({ ...it, json: { ...it.json, _story_qa: report } }));   // every item carries the report, so the IF node works on any of them
};

```

### 68. Build Opening Audio Requests

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Add Opening Pages [main 0 -> 0]
- **Configured output** Piper Opening TTS [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Add Opening Pages
- **Actual output** JSON keys page_kind, page_number, scene_id, scene_number, segment_count, segment_info, segments, status · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// BUILD OPENING AUDIO REQUESTS\n// Goes right AFTER \"Add Opening Pages\".\n// Makes the voice requests for the two opening pages only:\n//   Page 1  = every character says his/her own short introduction (with that character's own voice)\n//   Page 2  = the narrator asks the curious question, then says \"Let's find out!\"\n// The output has the same shape as \"Build Scene Audio Requests\", so the new Piper node can use the SAME settings\n// as \"Piper Scene TTS\" (body: {{ JSON.stringify({ segments: $json.segments }) }}).\n// No AI call here. Voices are taken from \"Piper Voice Director\", so each character sounds the same as in the story.\n// ============================================================\n\n// ===== SETTINGS =====\nconst NARRATOR_LENGTH = 1.14;     // narrator speed on page 2 (bigger = slower)\nconst QUESTION_LENGTH = 1.16;     // the curious question: a little slower, so the child can think\nconst INVITE_LENGTH   = 1.08;     // \"Let's find out!\": a little more excited\nconst INTRO_LENGTH    = 1.12;     // a character's introduction\nconst NOISE_SCALE     = 0.70;     // liveliness\nconst NOISE_W         = 0.82;     // rhythm variation\nconst SILENCE_NARRATOR  = 0.35;   // pause after each sentence (seconds)\nconst SILENCE_CHARACTER = 0.25;\nconst SEND_SENTENCE_SILENCE = true;   // same switch as in \"Build Scene Audio Requests\"\n// =====================\n\nconst clean = (s) => String(s ?? '').replace(/\\s+/g, ' ').trim();\nfunction cleanForSpeech(t) {\n  let s = String(t)\n    .replace(/[‘’]/g, \"'\").replace(/[“”]/g, '\"')\n    .replace(/[‐‑]/g, '-').replace(/\\s*[–—]\\s*/g, ', ')\n    .replace(/…/g, '...').replace(/\\s+/g, ' ').trim();\n  if (s && !/[.!?][\"')\\]]?$/.test(s)) s += '.';\n  return s;\n}\n\nconst pages = $input.all().filter((it) => ['meet_the_characters', 'todays_adventure'].includes(it.json?.page_kind));\nif (!pages.length) throw new Error('BUILD OPENING AUDIO REQUESTS: no opening pages found. This node must come right after \"Add Opening Pages\".');\nconst page1 = pages.find((p) => p.json.page_kind === 'meet_the_characters');\nconst wording = page1?.json?.wording || null;\n\n// ---------- voices from \"Piper Voice Director\" ----------\nlet clips = [];\ntry { clips = $('Piper Voice Director').all().map((i) => i.json || {}); } catch (e) { clips = []; }\nconst narratorClip = clips.find((c) => String(c.speaker || '').toLowerCase() === 'narrator' && c.voice);\nconst characterVoice = {};      // character_id -> voice\nclips.forEach((c) => { if (c.character_id && c.voice && !characterVoice[c.character_id]) characterVoice[c.character_id] = c.voice; });\nconst narratorVoice = narratorClip?.voice || Object.values(characterVoice)[0];\nif (!narratorVoice) throw new Error('BUILD OPENING AUDIO REQUESTS: no voices found in \"Piper Voice Director\". Run the narration part of the workflow first.');\n// a character who never speaks in the story has no voice yet: give him/her one that fits (stable, based on the id)\nconst pool = [...new Set(Object.values(characterVoice))];\nconst hash = (s) => [...String(s)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);\nconst voiceFor = (id) => characterVoice[id] || (pool.length ? pool[hash(id) % pool.length] : narratorVoice);\n\nfunction seg(text, voice, length, narrator) {\n  const s = { text: cleanForSpeech(text), voice, length_scale: length, noise_scale: NOISE_SCALE, noise_w: NOISE_W };\n  if (SEND_SENTENCE_SILENCE) s.sentence_silence = narrator ? SILENCE_NARRATOR : SILENCE_CHARACTER;\n  return s;\n}\n\nconst out = [];\nfor (const p of pages) {\n  const kind = p.json.page_kind;\n  const lines = Array.isArray(p.json.narration_lines) ? p.json.narration_lines : [];\n  const segments = [], info = [];\n  if (kind === 'meet_the_characters') {\n    for (const l of lines) {\n      const text = clean(l.text);\n      if (!text) continue;\n      const voice = voiceFor(l.speaker_id);\n      segments.push(seg(text, voice, INTRO_LENGTH, false));\n      info.push({ speaker: l.speaker_name || l.speaker_id, character_id: l.speaker_id, voice });\n    }\n  } else {\n    // page 2: the question and the invitation as two separate lines (different pace); fall back to the single combined line\n    const hook = clean(wording?.hook), invite = clean(wording?.lets_find_out);\n    if (hook) {\n      segments.push(seg(hook, narratorVoice, QUESTION_LENGTH, true)); info.push({ speaker: 'narrator', character_id: null, voice: narratorVoice, role: 'question' });\n      if (invite) { segments.push(seg(invite, narratorVoice, INVITE_LENGTH, true)); info.push({ speaker: 'narrator', character_id: null, voice: narratorVoice, role: 'invitation' }); }\n    } else {\n      for (const l of lines) { const t = clean(l.text); if (t) { segments.push(seg(t, narratorVoice, NARRATOR_LENGTH, true)); info.push({ speaker: 'narrator', character_id: null, voice: narratorVoice }); } }\n    }\n  }\n  if (!segments.length) throw new Error(`BUILD OPENING AUDIO REQUESTS: no text to speak for page ${p.json.page_number}.`);\n  out.push({\n    json: {\n      scene_id: `opening_page_${p.json.page_number}`,\n      scene_number: p.json.page_number,\n      page_number: p.json.page_number,\n      page_kind: kind,\n      segment_count: segments.length,\n      segments,\n      segment_info: info,\n      status: 'ready_for_scene_tts',\n    },\n  });\n}\nout.sort((a, b) => a.json.page_number - b.json.page_number);\nreturn out;"
}
```

### 69. Piper Opening TTS

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "waitBetweenTries": 2000}`
- **Configured input** Build Opening Audio Requests [main 0 -> 0]
- **Configured output** Attach Opening Audio [main 0 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Opening Audio Requests
- **Actual output** JSON keys page_kind, page_number, scene_id, scene_number, segment_count, segment_info, segments, status · binary audio · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "http://piper:5000/synthesize_scene",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": []
  },
  "sendBody": true,
  "contentType": "raw",
  "rawContentType": "application/json",
  "body": "={{ JSON.stringify({ segments: $json.segments }) }}",
  "options": {
    "batching": {
      "batch": {
        "batchSize": 3,
        "batchInterval": 0
      }
    },
    "response": {
      "response": {
        "responseFormat": "file",
        "outputPropertyName": "audio"
      }
    }
  }
}
```

### 70. Attach Opening Audio

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Piper Opening TTS [main 0 -> 0]
- **Configured output** Build Segment TTS Requests [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Piper Opening TTS
- **Actual output** JSON keys audio_file, duration_seconds, page_kind, page_number, scene_id, segment_count, speakers · binary audio · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// ATTACH OPENING AUDIO\n// Goes right AFTER \"Piper Opening TTS\" (the copy of \"Piper Scene TTS\").\n// Pairs each audio file with its page (same order as \"Build Opening Audio Requests\"),\n// gives it a clear name (page_1_narration.wav), and reads its length in seconds.\n// ============================================================\n\nconst reqs = $('Build Opening Audio Requests').all();\nconst incoming = $input.all();\nif (!incoming.length) throw new Error('ATTACH OPENING AUDIO: no audio arrived from \"Piper Opening TTS\".');\n\n// length of a WAV file in seconds (null if it is not a plain WAV)\nfunction wavSeconds(buf) {\n  try {\n    if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') return null;\n    let pos = 12, byteRate = 0;\n    while (pos + 8 <= buf.length) {\n      const id = buf.toString('ascii', pos, pos + 4), size = buf.readUInt32LE(pos + 4);\n      if (id === 'fmt ') byteRate = buf.readUInt32LE(pos + 16);\n      if (id === 'data') { const dataSize = Math.min(size, buf.length - pos - 8); return byteRate ? +(dataSize / byteRate).toFixed(2) : null; }\n      pos += 8 + size + (size % 2);\n    }\n  } catch (e) { /* not a WAV */ }\n  return null;\n}\n\nconst out = [];\nfor (let i = 0; i < incoming.length; i++) {\n  const req = reqs[i]?.json;\n  if (!req) throw new Error(`ATTACH OPENING AUDIO: audio ${i + 1} has no matching request.`);\n  // the audio can sit under any binary field name (\"data\" is the usual one)\n  const binKeys = Object.keys(incoming[i].binary || {});\n  const key = binKeys.includes('data') ? 'data' : binKeys.find((k) => /audio|wav|mpeg|ogg/i.test(incoming[i].binary[k].mimeType || '')) || binKeys[0];\n  if (!key) {\n    const j = incoming[i].json || {};\n    throw new Error(`ATTACH OPENING AUDIO: no audio file for opening page ${req.page_number}. Piper Opening TTS gave: json keys [${Object.keys(j).join(', ')}]` + (j.error ? ' error=' + JSON.stringify(j.error).slice(0, 200) : '') + '. In \"Piper Opening TTS\" set Options > Response > Response Format = File.');\n  }\n  const buf = await this.helpers.getBinaryDataBuffer(i, key);\n  const mime = incoming[i].binary[key].mimeType || 'audio/wav';\n  const ext = /mpeg|mp3/.test(mime) ? 'mp3' : /ogg/.test(mime) ? 'ogg' : 'wav';\n  const fileName = `page_${req.page_number}_narration.${ext}`;\n  out.push({\n    json: {\n      page_number: req.page_number,\n      scene_id: req.scene_id,\n      page_kind: req.page_kind,\n      audio_file: fileName,\n      duration_seconds: wavSeconds(buf),\n      segment_count: req.segment_count,\n      speakers: (req.segment_info || []).map((s) => s.speaker),\n    },\n    binary: { audio: await this.helpers.prepareBinaryData(buf, fileName, mime) },\n  });\n}\nreturn out;"
}
```

### 71. Check Pictures

- **Type and execution settings** `CUSTOM.velouraGroq` · `{"typeVersion": 1}`
- **Configured input** Convert Final Scene to Binary1 [main 0 -> 0], Pause for Vision [main 0 -> 0]
- **Configured output** Needs Redraw [main 0 -> 0]
- **Expected input** Item context and operation-specific JSON/binary
- **Expected output** Native operation emits transformed items, verification states, or fallback metadata.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** Convert Final Scene to Binary1, Pause for Vision
- **Actual output** JSON keys _any_pending, _any_retry, _attempt, _check_note, _loops, _problems, _status, _vision_waited, _wait_seconds, characters, decision_evidence_visible, educational_concept, isArtificialRecoveredEventItem, location, scene_id, scene_number, title · binary image · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** 1307 includes an invalid character count and rate-limit review exhaustion. The current operation validates numeric counts and bounds wait time. Provider unavailability can still leave preview-only scenes.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "operation": "CheckPictures"
}
```

Native operation and prompt source in `n8n/custom/operations/CheckPictures.js`.

```js
module.exports = async function ($, $input, $runIndex, sendRequest, loadSharp = () => require("sharp")) {
const sharp = loadSharp();

// ============================================================
// CHECK PICTURES  (between "Convert Final Scene to Binary1" and "Verify All Scenes Generated")  -  version 2: RATE-LIMIT SAFE
// Looks at the scene pictures with the Groq vision model and checks:
//   - every character of the scene is drawn exactly ONCE (no duplicates, none missing)
//   - no extra figures, and no figure that mixes two characters
//   - NEW: no drawn letters, words or speech bubbles inside the picture (the comic pages add the real text later)
// Groq's vision model allows only a few calls per minute. So:
//   - only scenes with 2 or more characters are checked (that is where characters get merged)
//   - the calls are made ONE AFTER ANOTHER with small pictures
//   - if Groq says "wait", this node stops, and the "Still Checking?" IF + "Pause for Vision" Wait node send the unchecked scenes back
//     here after the pause. Nothing is skipped silently any more.
// A scene that fails the check is drawn again (at most MAX_REGEN extra times); after that the last picture is used.
// The node always outputs the FULL set of scenes, so "Verify All Scenes Generated" and everything after it work as before.
// ============================================================

// ===== SETTINGS =====
const CHECK_PICTURES = true;                 // false = no check (original behaviour)
const CHECK_SINGLE_CHARACTER_SCENES = true; // true = also check scenes with only one character (more Groq calls)
const CHECK_FOR_TEXT = true;                // true = a picture that contains drawn letters, words or speech bubbles is drawn again (the comic pages add the real text later)

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const VISION_MODEL = 'qwen/qwen3.8-27b';     // the same vision model as "Build Scene Locator Requests"
const MAX_REGEN = 2;                          // extra drawings per scene when the check fails (3 drawings in total at most)
const IMAGE_WIDTH = 512;                      // small pictures = fewer tokens = fewer rate-limit problems
const MAX_LOOPS = 12;                          // how many pauses are allowed in total; after that the unchecked scenes are accepted
const CALL_TIMEOUT_MS = 30000;
const TIME_BUDGET_MS = 48000;                 // n8n stops a Code node after 60 s
const MIN_WAIT_SECONDS = 15;                  // shortest pause that is sent to the Wait node
// =====================

const t0 = Date.now();
const safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };
const clean = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

const incoming = $input.all();
// pictures that come back from the Wait node already carry their status; fresh pictures from "Convert Final Scene to Binary1" do not
const loopMode = incoming.length > 0 && incoming.every((i) => i.json?._status !== undefined);

const bible = {};
safe(() => ($('Validation1').first().json.data.character_bible || []).forEach((c) => { bible[c.character_id] = c; }), null);
const order = safe(() => $('Split Scenes').all().map((i) => i.json.scene_id), []) || [];

const sourceScenes = safe(() => $('Validation2').first().json.data.scenes, []) || [];
const lockedScenes = new Map(sourceScenes.map((scene) => [String(scene.scene_id), scene]));
const props = safe(() => $('Validation').first().json.data.recurring_objects, null)
  || safe(() => $('Story Planner').first().json.output.recurring_objects, []) || [];
const designs = props.slice(0, 3).map(o => o.name + ': ' + o.look).join('; ');
const places = (() => { try { return $('Validation').first().json.data.location_designs || []; } catch { return []; } })();
function settingFor(location) {
  const name = String(location || '').trim();
  const design = places.find(place => String(place.name).trim().toLowerCase() === name.toLowerCase());
  return design ? name + ', ' + design.look : name;
}

function visualEvidencePrompt(scene) {
  const point = scene?.decision_point;
  const question = point?.has_decision === true ? String(point.question || '').slice(0, 240) : '';
  return 'Compare the picture to this locked story action: ' +
    String(scene?.story_action || '').slice(0, 580) + '\nVisual brief: ' +
    String(scene?.visual_description || '').slice(0, 480) +
    '\nDecision question (when present): ' + question +
    '\nCheck only essential visible evidence: the central prop, action, and setting. ' +
    'Expected visible setting: ' + settingFor(scene?.location) + '. Report a blank studio backdrop replacing the location, incompatible landmark or furniture geometry, or an impossible grip that obscures the central action. Allow camera angle changes and intentionally distant background details. ' +
    'Canonical prop designs: ' + designs + '. Compare visible props with these designs. Report a clearly wrong colour, shape, or substitution in visual_issue, stating the observed and expected appearances. Require a prop to be visible only when essential to this moment. Compare faces, hair, clothing colours and body shapes with the character descriptions. Report a clear identity mismatch. Ignore ordinary lighting variations. ' +
    'For a single still, do not require a motion sequence, thoughts, tiny background items, or text. ' +
    'Add visual_issue to the JSON. Use an empty string when clearly consistent or uncertain. ' +
    'Otherwise describe the missing or contradicted essential evidence in at most 100 characters. ' +
    'Add decision_evidence_visible as a boolean. Use true only if the picture clearly shows the physical ' +
    'object or immediate situation necessary to understand the decision question, even if some choices are offscreen. ' +
    'Use false for absence, uncertainty, or no decision question.';
}

// ---------- the state of every scene ----------
const cur = new Map();   // scene_id -> { it, img, status, problems, note, attempt }
let loops = 0;
const waited = loopMode ? Number(incoming[0].json._vision_waited || 0) + Number(incoming[0].json._wait_seconds || 0) : 0;
if (loopMode) {
  loops = (Number(incoming[0].json._loops) || 0) + 1;
  for (const it of incoming) {
    cur.set(it.json.scene_id, { it, img: it.binary?.image, status: it.json._status, problems: it.json._problems || [], note: it.json._check_note || '', decisionVisible: it.json.decision_evidence_visible === true, attempt: it.json._attempt || 1 });
  }
} else {
  // fresh pictures: rebuild the picture of every scene from all drawing rounds so far (a later picture replaces an earlier one)
  const rounds = [];
  for (let r = 0; r < 30; r++) {
    const its = safe(() => $('Convert Final Scene to Binary1').all(0, r), null);
    if (!its || !its.length) break;
    rounds.push(its);
  }
  if (!rounds.length) rounds.push(incoming);
  const latest = new Map(), attempts = {};
  rounds.forEach((its) => its.forEach((it) => {
    const id = it.json?.scene_id;
    if (!id || !it.binary?.image?.data) return;
    latest.set(id, it); attempts[id] = (attempts[id] || 0) + 1;
  }));
  const justMade = new Set(incoming.map((i) => i.json.scene_id));
  const previous = $runIndex > 0 ? safe(() => $('Check Pictures').all(0, $runIndex - 1), []) : [];
  const previousById = new Map(previous.map((item) => [item.json.scene_id, item.json]));
  for (const [id, it] of latest) {
    const many = (it.json.characters || []).length >= 2;
    let status = justMade.has(id) ? 'pending' : 'ok';
    let note = '';
    const hasDecision = lockedScenes.get(String(id))?.decision_point?.has_decision === true;
    if (status === 'pending' && (!CHECK_PICTURES || (!many && !hasDecision && !CHECK_SINGLE_CHARACTER_SCENES))) {
      status = 'accepted_unchecked'; note = CHECK_PICTURES ? 'one character: not checked' : 'check switched off';
    }
    const prior = justMade.has(id) ? null : previousById.get(id);
    cur.set(id, { it, img: it.binary.image, status: prior?._status || status,
      problems: prior?._problems || [], note: prior?._check_note || note,
      decisionVisible: prior?.decision_evidence_visible === true, attempt: attempts[id] });
  }
}

// ---------- the check of ONE picture ----------
// returns { state: 'done', problems, note } | { state: 'wait', seconds, note } | { state: 'skip', note }
async function checkOne(id, s) {
  const expected = (s.it.json.characters || []).map(String);
  const small = await sharp(Buffer.from(s.img.data, 'base64')).resize({ width: IMAGE_WIDTH, withoutEnlargement: true }).jpeg({ quality: 70 }).toBuffer();
  const list = expected.map((cid) => `- ${cid}: ${bible[cid]?.name || cid} (${bible[cid]?.visual_identity_summary || 'no description'})`).join('\n');
  const evidence = lockedScenes.get(String(id));
  const text =
    'Inspect ONLY the attached image. First locate each distinct body by its head and torso. Count each body once. A lens, reflection, prop, or printed picture is not another body. ' +
    'Match the visible bodies to these IDs: ' + list + '\n' + visualEvidencePrompt(evidence) +
    '\nAlso flag a clearly photographic or 3D-rendered scene when the requested style is flat outlined 2D. ' +
    'Return JSON. Use these exact, case-sensitive keys in counts: ' + JSON.stringify(expected) + '. Include an explicit non-negative integer for every ID. Then include extra_figures (integer), mixed_figures (boolean), has_text (boolean), visual_issue (string), decision_evidence_visible (boolean), and note (brief visible evidence).';

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await sendRequest({
        method: 'POST', url: GROQ_URL, json: true, timeout: CALL_TIMEOUT_MS, returnFullResponse: true, ignoreHttpStatusErrors: true,
        headers: {  'Content-Type': 'application/json' },
        body: {
          model: VISION_MODEL, temperature: 0, max_completion_tokens: 1200, response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: [{ type: 'text', text }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + small.toString('base64') } }] }],
        },
      });
      if (r.statusCode >= 200 && r.statusCode < 300) {
        const c = String(r.body?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '');
        const a = JSON.parse(c.slice(c.indexOf('{'), c.lastIndexOf('}') + 1));
        const counts = new Map();
        for (const [key, value] of Object.entries(a.counts || {})) {
          const normalized = key.trim().toLowerCase();
          if (counts.has(normalized)) throw new Error('vision response repeated a character count key');
          counts.set(normalized, value);
        }
        const problems = [];
        for (const cid of expected) {
          const raw = counts.get(cid.toLowerCase());
          const count = typeof raw === 'string' && /^\d+$/.test(raw.trim()) ? Number(raw) : raw;
          if (!Number.isInteger(count) || count < 0) {
            throw new Error('vision response did not provide a valid count for ' + (bible[cid]?.name || cid));
          }
          if (count === 0) problems.push({ type: 'missing', id: cid, detail: 'Missing character ' + (bible[cid]?.name || cid) });
          else if (count > 1) problems.push({ type: 'repeated', id: cid, count });
        }
        if (Number(a.extra_figures) > 0) problems.push({ type: 'extra', count: Number(a.extra_figures) });
        if (a.mixed_figures === true) problems.push({ type: 'mixed' });
        if (CHECK_FOR_TEXT && a.has_text === true) problems.push({ type: 'text' });
        const issue = typeof a.visual_issue === 'string' ? clean(a.visual_issue).slice(0, 100) : '';
        if (issue) problems.push({ type: 'visual_alignment', detail: issue });
        return { state: 'done', problems, note: clean(a.note).slice(0, 160),
          decisionVisible: a.decision_evidence_visible === true && !issue };
      }
      if (r.statusCode === 401 || r.statusCode === 403) throw new Error('CHECK PICTURES: Groq rejected the API key (HTTP ' + r.statusCode + '). Check the selected Groq credential.');
      if (r.statusCode === 404) throw new Error('CHECK PICTURES: Groq says the vision model "' + VISION_MODEL + '" was not found (HTTP 404). Change VISION_MODEL at the top of this node.');
      if (r.statusCode === 429 || r.statusCode >= 500) {
        const header = String(r.headers?.['retry-after'] ?? '').trim();
        const numeric = header ? Number(header) : NaN;
        const date = header && !Number.isFinite(numeric) ? Date.parse(header) : NaN;
        const text = String(r.body?.error?.message || '').split(/try again in\s+/i)[1] || '';
        const durations = [...text.matchAll(/^(?:\s*)(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m(?!s))?(?:(\d+(?:\.\d+)?)s)?(?:(\d+(?:\.\d+)?)ms)?/gi)][0];
        const duration = durations ? durations.slice(1).reduce((total, part, i) => total + Number(part || 0) * [3600, 60, 1, 0.001][i], 0) : 0;
        const wait = Number.isFinite(numeric) ? numeric : Number.isFinite(date)
          ? (date - Date.now()) / 1000 : duration || 60;
        if (wait > 600) return { state: 'skip', note: 'Visual review quota requires a cooldown longer than 10 minutes' };
        return { state: 'wait', seconds: Math.max(MIN_WAIT_SECONDS, Math.ceil(wait) + 3),
          note: r.statusCode === 429 ? 'Waiting for visual-review quota' : 'Waiting for the visual-review service' };
      }
      return { state: 'skip', note: `check not possible (Groq ${r.statusCode})` };
    } catch (e) {
      if (String(e.message || '').startsWith('CHECK PICTURES')) throw e;          // bad key / model: stop loudly
      if (attempt === 1) return { state: 'skip', note: 'check failed: ' + String(e.message || e).slice(0, 100) };
    }
  }
  return { state: 'skip', note: 'check not possible' };
}

// ---------- check the scenes that are still waiting, one after another ----------
let waitSeconds = 0;
const ids = [...cur.keys()].sort((a, b) => (order.indexOf(a) === -1 ? 999 : order.indexOf(a)) - (order.indexOf(b) === -1 ? 999 : order.indexOf(b)));
for (const id of ids) {
  const s = cur.get(id);
  if (s.status !== 'pending') continue;
  if (Date.now() - t0 > TIME_BUDGET_MS - 8000) { waitSeconds = Math.max(waitSeconds, MIN_WAIT_SECONDS); break; }   // no time left: the rest waits for the next round
  const res = await checkOne.call(this, id, s);
  s.note = res.note || '';
  if (res.state === 'done') {
    s.problems = res.problems;
    s.decisionVisible = res.decisionVisible === true;
    if (res.problems.length === 0) s.status = 'ok';
    else if (s.attempt <= MAX_REGEN) s.status = 'retry';
    else s.status = 'accepted_with_problems';
  } else if (res.state === 'skip') {
    s.status = 'accepted_unchecked';
  } else {                      // Groq asks us to wait: stop here, the rest is checked after the pause
    waitSeconds = res.seconds;
    break;
  }
}

// too many pauses: accept what is left, so the workflow can never wait forever
if ([...cur.values()].some((s) => s.status === 'pending') && (loops >= MAX_LOOPS || waited + Math.max(waitSeconds, MIN_WAIT_SECONDS) > 90)) {
  for (const s of cur.values()) if (s.status === 'pending') { s.status = 'accepted_unchecked'; s.note = 'check not possible (rate limit, gave up)'; }
  waitSeconds = 0;
}

const anyPending = [...cur.values()].some((s) => s.status === 'pending');
const anyRetry = !anyPending && [...cur.values()].some((s) => s.status === 'retry');   // redraw only when every scene has been checked

return ids.map((id) => {
  const s = cur.get(id);
  const base = Object.fromEntries(Object.entries(s.it.json).filter(([k]) => !k.startsWith('_')));
  base.decision_evidence_visible = s.status === 'ok' && s.decisionVisible === true;
  return {
    json: {
      ...base,
      _attempt: s.attempt, _status: s.status, _problems: s.problems, _check_note: s.note,
      _any_retry: anyRetry, _any_pending: anyPending, _wait_seconds: anyPending ? Math.max(waitSeconds, MIN_WAIT_SECONDS) : 0, _loops: loops, _vision_waited: waited,
    },
    binary: { image: s.img },
  };
});
};

```

### 72. Needs Redraw

- **Type and execution settings** `n8n-nodes-base.if` · `{"typeVersion": 2.3}`
- **Configured input** Check Pictures [main 0 -> 0]
- **Configured output** Prepare Regeneration [main 0 -> 0], Still Checking? [main 1 -> 0]
- **Expected input** Incoming item evaluated by configured conditions
- **Expected output** Original item on true or false output.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Check Pictures
- **Actual output** JSON keys _any_pending, _any_retry, _attempt, _check_note, _loops, _problems, _status, _vision_waited, _wait_seconds, characters, decision_evidence_visible, educational_concept, isArtificialRecoveredEventItem, location, scene_id, scene_number, title · binary image · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "conditions": {
    "options": {
      "caseSensitive": true,
      "leftValue": "",
      "typeValidation": "strict",
      "version": 3
    },
    "conditions": [
      {
        "id": "41b1e720-6c3a-4aa0-bb95-432a093605a6",
        "leftValue": "={{ $json._any_retry }}",
        "rightValue": "",
        "operator": {
          "type": "boolean",
          "operation": "true",
          "singleValue": true
        }
      }
    ],
    "combinator": "and"
  },
  "options": {}
}
```

### 73. Prepare Regeneration

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Needs Redraw [main 0 -> 0]
- **Configured output** Route by Reference Count [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Needs Redraw
- **Actual output** JSON keys _regen_attempt, characters, educational_concept, location, reference_image_count, scene_id, scene_number, scene_prompt, scene_prompt_length, title · binary input_image_0, input_image_1 · executions 1299, 1302, 1307, 1310, 1327, 1329
- **Finding** 1329 showed prompts losing the scene action under a long correction. The previous change introduced a compact action-first redraw brief. A post-change live recovery remains unverified.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================\n// PREPARE REGENERATION  (new node: on the \"needs a redraw\" branch of the IF node, then into \"Route by Reference Count\")\n// Takes only the scenes that failed the picture check and builds a new drawing request for each:\n// the same prompt and the same character reference pictures as the first time, plus a short, stronger instruction.\n// ============================================================\n\nconst MAX_PROMPT = 875;                       // same limit as \"Build Scene Reference + Prompt\"\n\nconst retry = $input.all().filter((i) => i.json._status === 'retry');\nif (!retry.length) return [];\n\nconst originals = $('Prepare Scene Reference Images').all();\nconst byId = {};\noriginals.forEach((o) => { byId[o.json.scene_id] = o; });\n\nconst bible = {};\ntry { ($('Validation1').first().json.data.character_bible || []).forEach((c) => { bible[c.character_id] = c; }); } catch (e) { /* fine */ }\nconst nameOf = (id) => bible[id]?.name || id;\n\nfunction fit(base, suffix) {\n  const room = MAX_PROMPT - suffix.length;\n  if (base.length <= room) return base + suffix;\n  const cut = base.slice(0, room);\n  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(', '));\n  return (stop > room * 0.5 ? cut.slice(0, stop) : cut.replace(/\\s+\\S*$/, '')).replace(/[.,;:\\s]+$/, '') + suffix;\n}\n\nreturn retry.map((it) => {\n  const orig = byId[it.json.scene_id];\n  if (!orig) throw new Error(`Prepare Regeneration: no original drawing request found for scene \"${it.json.scene_id}\".`);\n  const n = (orig.json.characters || []).length;\n  const problems = it.json._problems || [];\n  const detail = [];\n  const rep = problems.filter((p) => p.type === 'repeated').map((p) => nameOf(p.id));\n  const mis = problems.filter((p) => p.type === 'missing').map((p) => nameOf(p.id));\n  if (rep.length) detail.push(`${rep.join(' and ')} must appear only once`);\n  if (mis.length) detail.push(`${mis.join(' and ')} must be clearly visible`);\n  if (problems.some((p) => p.type === 'mixed')) detail.push('no character may look like a mix of two characters');\n  if (problems.some((p) => p.type === 'extra')) detail.push('no extra figures');\n  if (problems.some((p) => p.type === 'text')) detail.push('no text, no letters, no words, no speech bubbles anywhere in the picture');\n  const visual = problems.find((p) => p.type === 'visual_alignment');\n  if (visual) detail.unshift('Fix this visual mismatch while keeping the intended action and reference designs: ' + String(visual.detail || '').replace(/\\s+/g, ' ').trim().slice(0, 220));\n  const suffix = `. REDRAW: exactly ${n} separate character${n > 1 ? 's' : ''}, each drawn once with its own face, body and clothes` + (detail.length ? '; ' + detail.join('; ') : '');\n  const core = orig.json.scene_redraw_core || orig.json.scene_prompt || '';\n  const correction = suffix.trim().slice(1).replace(/^\\s+/, '');\n  // Keep the intended action first, because the failed image description may name misleading objects.\n  const prompt = fit(String(core), \". \" + correction);\n  return {\n    json: { ...orig.json, scene_prompt: prompt, scene_prompt_length: prompt.length, _regen_attempt: it.json._attempt },\n    binary: orig.binary,\n  };\n});"
}
```

### 74. Still Checking?

- **Type and execution settings** `n8n-nodes-base.if` · `{"typeVersion": 2.3}`
- **Configured input** Needs Redraw [main 1 -> 0]
- **Configured output** Pause for Vision [main 0 -> 0], Verify All Scenes Generated [main 1 -> 0]
- **Expected input** Incoming item evaluated by configured conditions
- **Expected output** Original item on true or false output.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Needs Redraw
- **Actual output** JSON keys _any_pending, _any_retry, _attempt, _check_note, _loops, _problems, _status, _vision_waited, _wait_seconds, characters, decision_evidence_visible, educational_concept, isArtificialRecoveredEventItem, location, scene_id, scene_number, title · binary image · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "conditions": {
    "options": {
      "caseSensitive": true,
      "leftValue": "",
      "typeValidation": "strict",
      "version": 3
    },
    "conditions": [
      {
        "id": "b5ed18bc-6b00-466e-a1d0-8115f8fe4ecb",
        "leftValue": "={{ $json._any_pending }}",
        "rightValue": "",
        "operator": {
          "type": "boolean",
          "operation": "true",
          "singleValue": true
        }
      }
    ],
    "combinator": "and"
  },
  "options": {}
}
```

### 75. Build Segment TTS Requests

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Attach Opening Audio [main 0 -> 0]
- **Configured output** Piper Segment TTS [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Attach Opening Audio
- **Actual output** JSON keys kind, length_scale, noise_scale, noise_w, order, page_number, panel_id, sentence_silence, speaker, text, voice, voice_source · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================================\n// NODE: Build Segment TTS Requests          (Code node, mode: Run Once for All Items)\n// Creates ONE item per spoken line (narrator caption, character line, page title,\n// recap, closing). Each item is sent to Piper /synthesize by the next node.\n// ============================================================================\n\n// ------------------------------- CONFIG -------------------------------------\nconst PAGES_NODE = 'Add Opening Pages';      // node whose items are the FINAL comic pages (they contain \"panels\")\nconst INPUT_NODE = 'Input';                  // node that has the story topic (only used for the video title)\nconst VOICE_NODE = 'Piper Voice Director';   // node used to find each character's voice\n\nconst VOICE_OVERRIDES = {};                  // optional, wins over everything, e.g.\n                                             // { narrator: 'en_US-lessac-medium', foxy: 'en_US-ryan-medium', bunny: 'en_US-amy-medium' }\nconst NARRATOR_VOICE = 'en_US-lessac-medium';\nconst FALLBACK_VOICES = ['en_US-ryan-medium', 'en_US-amy-medium', 'en_US-hfc_female-medium', 'en_GB-alan-medium'];\n\nconst NARRATOR_LENGTH_SCALE = 1.10;          // above 1 = slower (kid friendly)\nconst CHARACTER_LENGTH_SCALE = 1.05;\nconst NOISE_SCALE = 0.667;\nconst NOISE_W = 0.8;\nconst SENTENCE_SILENCE = 0.25;               // pause between sentences inside one line (seconds)\n\nconst READ_PAGE_TITLES = false;              // the page title is shown on screen as a chapter label, it is not spoken\nconst ADD_COVER = true;                      // the narrator says the story title over the cover card\nconst ADD_OPENING = true;                    // character introductions + the curious question of the two opening pages\nconst INTRO_LENGTH = 1.12, QUESTION_LENGTH = 1.16, INVITE_LENGTH = 1.08, COVER_LENGTH = 1.15;\nconst USE_STORY_NARRATION = true;            // the narrator TELLS the story (3 sentences per scene, one per picture) instead of reading the short comic captions\nconst NARRATION_NODE = 'Final Report';       // holds narrator_story for every scene\nconst SCENES_NODE = 'Validation2';           // holds the scenes (decision points)\nconst CROPS_NODE = 'Crop Comic Panels';      // tells which scene a panel belongs to\nconst PLAN_NODE = 'Validation';              // story plan (key facts for the lesson card)\nconst MAX_NARRATION_SENTENCES = 3;           // 2 = shorter video\nconst ADD_THINK = true;                      // \"Pause and think\" card from the scene that has a decision point\nconst THINK_INTRO = 'Pause and think.';\nconst ADD_RECAP = true;                      // \"Let us remember ...\" card built from the story's key facts\nconst RECAP_INTRO = 'Let us remember.';\nconst ADD_CLOSING = true;\nconst CLOSING_TEXT = 'Now it is your turn. What would you do?';\n// ----------------------------------------------------------------------------\n\nconst VOICE_RE = /^[a-z]{2}_[A-Z]{2}-[\\w]+-(x_low|low|medium|high)$/;\nconst clean = (t) => String(t == null ? '' : t).replace(/\\s+/g, ' ').trim();\nconst lc = (t) => clean(t).toLowerCase();\n\n// ---- 1. the final comic pages ----\nlet pageItems;\ntry {\n  pageItems = $('Add Opening Pages').all().map((i) => i.json);\n} catch (e) {\n  throw new Error(`Cannot read node \"${PAGES_NODE}\". Check the name in the CONFIG block. (${e.message})`);\n}\nconst comic = pageItems\n  .filter((p) => p && Array.isArray(p.panels) && p.panels.length)\n  .sort((a, b) => (a.page_number || 0) - (b.page_number || 0));\nif (!comic.length) {\n  throw new Error(`No comic pages with \"panels\" found in \"${PAGES_NODE}\". Keys seen: ${\n    pageItems.slice(0, 3).map((p) => Object.keys(p || {}).join(',')).join(' | ')}`);\n}\n\n// ---- 2. voices ----\nfunction findVoices(root) {\n  const map = {};\n  const idKeys = ['speaker', 'character_id', 'character', 'id', 'name', 'role', 'speaker_id'];\n  const skip = new Set(['voice', 'voice_name', 'model', 'voice_model']);\n  (function walk(o) {\n    if (Array.isArray(o)) { o.forEach(walk); return; }\n    if (!o || typeof o !== 'object') return;\n    const v = [o.voice, o.voice_name, o.voice_model].find((x) => typeof x === 'string' && VOICE_RE.test(x));\n    if (v) {\n      for (const k of idKeys) {\n        if (typeof o[k] === 'string' && o[k].trim()) { const id = lc(o[k]); if (!(id in map)) map[id] = v; break; }\n      }\n    }\n    for (const [k, val] of Object.entries(o)) {\n      if (typeof val === 'string' && VOICE_RE.test(val)) {\n        if (!skip.has(k) && !(lc(k) in map)) map[lc(k)] = val;      // shape { foxy: 'en_US-ryan-medium' }\n      } else walk(val);\n    }\n  })(root);\n  return map;\n}\n\nlet directorVoices = {};\ntry { directorVoices = findVoices($('Piper Voice Director').all().map((i) => i.json)); } catch (e) { /* node missing: use fallbacks */ }\n\nconst fallbackOrder = [];\nfunction voiceFor(speaker) {\n  const id = lc(speaker) || 'narrator';\n  if (VOICE_OVERRIDES[id]) return { voice: VOICE_OVERRIDES[id], source: 'override' };\n  if (directorVoices[id]) return { voice: directorVoices[id], source: 'voice_director' };\n  if (id === 'narrator') return { voice: NARRATOR_VOICE, source: 'default' };\n  if (!fallbackOrder.includes(id)) fallbackOrder.push(id);\n  return { voice: FALLBACK_VOICES[(fallbackOrder.indexOf(id)) % FALLBACK_VOICES.length], source: 'fallback' };\n}\n\n// ---- 3. lines ----\nconst out = [];\nfunction add(kind, page_number, panel_id, speaker, text, order, length) {\n  text = clean(text);\n  if (!text) return;\n  const id = lc(speaker) || 'narrator';\n  const { voice, source } = voiceFor(id);\n  out.push({ json: {\n    kind, page_number, panel_id, speaker: id, order, text, voice, voice_source: source,\n    length_scale: length || (id === 'narrator' ? NARRATOR_LENGTH_SCALE : CHARACTER_LENGTH_SCALE),\n    noise_scale: NOISE_SCALE, noise_w: NOISE_W, sentence_silence: SENTENCE_SILENCE,\n  } });\n}\n\n// ---- 3a. cover: the narrator says the story title ----\nlet storyTitle = '';\ntry { storyTitle = clean($('Validation').first().json.data.title); } catch (e) { /* no planner node */ }\nif (!storyTitle) { try { storyTitle = clean($('Input').first().json.topic); } catch (e) { /* no Input node */ } }\nif (ADD_COVER && storyTitle) add('cover', 0, null, 'narrator', storyTitle, 0, COVER_LENGTH);\n\n// ---- 3b. the two opening pages: every line gets its own audio, so the video can follow each card ----\nif (ADD_OPENING) {\n  const openers = pageItems.filter((p) => p && ['meet_the_characters', 'todays_adventure'].includes(p.page_kind))\n    .sort((a, b) => (a.page_number || 0) - (b.page_number || 0));\n  const wording = (openers.find((p) => p.page_kind === 'meet_the_characters') || {}).wording || null;\n  for (const op of openers) {\n    let n = 0;\n    if (op.page_kind === 'meet_the_characters') {\n      for (const l of (op.narration_lines || [])) add('opening', op.page_number, null, l.speaker_id, l.text, n++, INTRO_LENGTH);\n    } else {\n      const hook = clean(wording && wording.hook), invite = clean(wording && wording.lets_find_out);\n      if (hook) {\n        add('opening', op.page_number, null, 'narrator', hook, n++, QUESTION_LENGTH);\n        if (invite) add('opening', op.page_number, null, 'narrator', invite, n++, INVITE_LENGTH);\n      } else {\n        for (const l of (op.narration_lines || [])) add('opening', op.page_number, null, 'narrator', l.text, n++, NARRATOR_LENGTH_SCALE);\n      }\n    }\n  }\n}\n\nconst safe = (fn, fallback) => { try { const v = fn(); return v === undefined || v === null ? fallback : v; } catch (e) { return fallback; } };\nconst sentences = (t) => (clean(t).match(/[^.!?]+[.!?]+[\"')\\]]*|[^.!?]+$/g) || []).map(clean).filter(Boolean);\n\n// narrator_story of every scene (written by the storytelling step)\nconst narrationByScene = {};\nif (USE_STORY_NARRATION) {\n  for (const s of safe(() => $('Final Report').first().json.storytelling, [])) {\n    if (s && s.scene_id && clean(s.narrator_story)) narrationByScene[s.scene_id] = clean(s.narrator_story);\n  }\n}\n// which scene a panel belongs to\nconst sceneOfPanel = {};\nfor (const it of safe(() => $('Crop Comic Panels').all(), [])) {\n  if (it.json && it.json.panel_id) sceneOfPanel[String(it.json.panel_id)] = it.json.scene_id;\n}\n\nconst learning = [];\nconst pageOfScene = {};\nfor (const pg of comic) {\n  if (READ_PAGE_TITLES) add('page_title', pg.page_number, null, 'narrator', pg.page_title, 0);\n  const panels = pg.panels;\n\n  // the scene of this page = the scene most of its panels belong to\n  const ids = panels.map((p) => sceneOfPanel[String(p.panel_id)] || p.scene_id).filter(Boolean);\n  const sid = ids.length ? ids.sort((x, y) => ids.filter((v) => v === y).length - ids.filter((v) => v === x).length)[0] : null;\n  if (sid) pageOfScene[sid] = pg.page_number;\n\n  // spread the narrator's sentences over the panels: sentence 1 -> panel 1, sentence 2 -> panel 2 ...\n  const told = (sid && narrationByScene[sid]) ? sentences(narrationByScene[sid]).slice(0, MAX_NARRATION_SENTENCES) : [];\n  const perPanel = panels.map(() => '');\n  told.forEach((sent, i) => { const k = Math.min(i, panels.length - 1); perPanel[k] = clean(`${perPanel[k]} ${sent}`); });\n\n  panels.forEach((pn, pi) => {\n    let n = 0;\n    const dialogue = pn.dialogue || [];\n    // story sentence for this panel; the old caption is only a fallback (never a panel without any voice)\n    let narration = perPanel[pi];\n    if (!narration && (!told.length || !dialogue.length)) narration = clean(pn.narration) || clean(pn.visible_caption);\n    add('panel', pg.page_number, pn.panel_id, 'narrator', narration, n++);\n    for (const d of dialogue) add('panel', pg.page_number, pn.panel_id, d.character_id, d.text, n++);\n    if (clean(pn.learning_point) && !learning.includes(clean(pn.learning_point))) learning.push(clean(pn.learning_point));\n  });\n}\nconst lastPage = comic[comic.length - 1].page_number;\n\n// ---- 3c. \"pause and think\": the first scene that has a decision point ----\nif (ADD_THINK) {\n  for (const sc of safe(() => $('Validation2').first().json.data.scenes, [])) {\n    const dp = sc && sc.decision_point;\n    if (dp && dp.has_decision && clean(dp.question) && pageOfScene[sc.scene_id] != null) {\n      add('think', pageOfScene[sc.scene_id], null, 'narrator', `${THINK_INTRO} ${clean(dp.question)}`, 0, 1.12);\n      break;\n    }\n  }\n}\n\n// ---- 3d. the lesson card: the 3 key facts of the story plan (fallback: the panels' learning points) ----\nconst keyFacts = safe(() => $('Validation').first().json.data.key_facts, []).map(clean).filter(Boolean);\nconst lesson = (keyFacts.length ? keyFacts : learning).slice(0, 3);\nif (ADD_RECAP && lesson.length) {\n  add('recap', lastPage, null, 'narrator', `${RECAP_INTRO} ${lesson.map((l) => l.replace(/[.!?]+$/, '') + '.').join(' ')}`, 0);\n}\nif (ADD_CLOSING && clean(CLOSING_TEXT)) add('closing', lastPage, null, 'narrator', CLOSING_TEXT, 0);\n\nif (!out.length) throw new Error('No spoken lines found (no captions and no dialogue in any panel).');\nreturn out;"
}
```

### 76. Piper Segment TTS

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "waitBetweenTries": 2000}`
- **Configured input** Build Segment TTS Requests [main 0 -> 0]
- **Configured output** SS Progress: narration ready [main 0 -> 0], Build Video Payload [main 0 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Segment TTS Requests
- **Actual output** JSON keys kind, length_scale, noise_scale, noise_w, order, page_number, panel_id, sentence_silence, speaker, text, voice, voice_source · binary audio · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "http://piper:5000/synthesize_scene",
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={{\n  {\n    \"segments\": [\n      {\n        \"text\": $json.text,\n        \"voice\": $json.voice,\n        \"length_scale\": $json.length_scale,\n        \"noise_scale\": $json.noise_scale,\n        \"noise_w\": $json.noise_w,\n        \"sentence_silence\": $json.sentence_silence\n      }\n    ]\n  }\n}}",
  "options": {
    "batching": {
      "batch": {
        "batchSize": 3,
        "batchInterval": 0
      }
    },
    "response": {
      "response": {
        "responseFormat": "file",
        "outputPropertyName": "audio"
      }
    }
  }
}
```

### 77. Build Video Payload

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Piper Segment TTS [main 0 -> 0]
- **Configured output** Build Story Quiz [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Piper Segment TTS
- **Actual output** JSON keys characters, panels, payload_mb, scenes, title, voice_lines · binary payload · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// ============================================================================\n// NODE: Build Video Payload  (v3)             Code node, mode: Run Once for All Items\n// Input : the audio files coming back from \"Piper Segment TTS\" (one item per line,\n//         same order as the items of \"Build Segment TTS Requests\")\n// Output: ONE item with a binary file \"payload\" (JSON) for the \"Render Video\" node\n// Everything is read from the workflow itself, so it works for every story.\n// ============================================================================\n\n// ------------------------------- CONFIG -------------------------------------\n// NOTE: the node names below are also written out literally in the code ($('Node Name')) on purpose:\n// the code runner then only loads the data of those nodes, which is much faster. If you rename a node, rename it in both places.\nconst SEGMENTS_NODE = 'Build Segment TTS Requests';   // the spoken lines\nconst PAGES_NODE = 'Add Opening Pages';               // the 2 opening pages + the comic pages (page titles, panel list)\nconst CROPS_NODE = 'Crop Comic Panels';               // one clean picture per panel (without speech bubbles)\nconst PLAN_NODE = 'Validation';                       // story plan: title, target age, concepts, topic\nconst BIBLE_NODE = 'Validation1';                     // character names\nconst SCENES_NODE = 'Validation2';                    // scenes with the decision point (\"pause and think\" card)\nconst INPUT_NODE = 'Input';                           // only used when the plan has no title\nconst TTS_AUDIO_KEY = 'audio';                        // binary field name returned by Piper Segment TTS\n\nconst TITLE_OVERRIDE = '';                            // type a title here to replace the story title\nconst COVER_KICKER = '';                              // small line above the title ('' = automatic)\n// options for the video service. Examples:\n//   { quality: 'preview' }   fast 960x540 test render        { captions: false }   no captions\n//   { cover: false }         no cover card                    { end_cards: false }  no lesson cards\n//   { music_volume: 0.1 }    louder background music (needs a file in video-assets/music)\nconst OPTIONS = { shot_direction: 'model' };\n// ----------------------------------------------------------------------------\n\nconst self = this;\nconst clean = (t) => String(t == null ? '' : t).replace(/\\s+/g, ' ').trim();\nconst lc = (t) => clean(t).toLowerCase();\nconst titleCase = (s) => clean(String(s).replace(/[_-]+/g, ' ')).replace(/\\b\\w/g, (c) => c.toUpperCase());\n\n// read the bytes of ANY binary (also from other nodes; the task runner has no stream helpers)\nasync function bufOf(bin, what) {\n  if (!bin) throw new Error(`${what}: no binary data`);\n  try {\n    return await self.helpers.getBinaryDataBuffer(0, { ...bin, mimeType: bin.mimeType || 'application/octet-stream' });\n  } catch (e) {\n    throw new Error(`${what}: could not read binary (${e.message})`);\n  }\n}\nconst b64Of = async (bin, what) => (await bufOf(bin, what)).toString('base64');\n\n// read several binaries at the same time (6 at once) - much faster than one after the other\nasync function mapLimit(items, limit, fn) {\n  const out = new Array(items.length);\n  let next = 0;\n  const run = async () => { while (true) { const i = next++; if (i >= items.length) return; out[i] = await fn(items[i], i); } };\n  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));\n  return out;\n}\n\nconst describe = (item) => Object.entries((item && item.binary) || {}).map(([k, b]) => `${k} (${b.fileName || 'no name'}, ${b.mimeType || '?'})`).join('; ') || 'no binary';\nconst isImage = (b) => /^image\\//.test(b.mimeType || '') || /\\.(jpe?g|png|webp)$/i.test(b.fileName || '');\nconst pickImage = (item, prefer) => {\n  const bin = (item && item.binary) || {};\n  if (prefer && bin[prefer]) return bin[prefer];\n  return Object.values(bin).find(isImage) || null;\n};\nconst safe = (fn, fallback) => { try { const v = fn(); return v === undefined ? fallback : v; } catch (e) { return fallback; } };\n\n// ---- 1. the voice lines and their audio ----\nconst requests = $('Build Segment TTS Requests').all();\nconst results = $input.all();\nif (requests.length !== results.length) {\n  throw new Error(`Piper returned ${results.length} audio files but ${requests.length} lines were requested. `\n    + 'Open \"Piper Segment TTS\" and check that no item failed.');\n}\nconst lines = await mapLimit(results, 6, async (res, i) => {\n  const r = requests[i].json || {};\n  const bin = (res.binary || {})[TTS_AUDIO_KEY];\n  if (!bin) throw new Error(`Line ${i + 1} (${r.kind} ${r.panel_id || ''} \"${r.text}\") has no \"${TTS_AUDIO_KEY}\" binary. Found: ${describe(res)}`);\n  return { ...r, speaker: lc(r.speaker) || 'narrator', audio_b64: await b64Of(bin, `audio of line ${i + 1}`) };\n});\nconst linesOf = (pred) => lines.filter(pred);          // keep the story order of \"Build Segment TTS Requests\" (panel by panel)\n\n// ---- 2. characters (names for the name tags) ----\nconst characters = {};\nconst bible = safe(() => $('Validation1').first().json.data.character_bible, []) || [];\nfor (const c of bible) {\n  const id = lc(c.character_id || c.id || c.name);\n  if (id) characters[id] = { name: clean(c.name) || titleCase(id) };\n}\nconst known = (id) => {\n  id = lc(id);\n  if (id && id !== 'narrator' && !characters[id]) characters[id] = { name: titleCase(id) };\n  return id;\n};\nconst idList = (arr) => (Array.isArray(arr) ? arr : []).map((c) => known(typeof c === 'string' ? c : (c && (c.character_id || c.id || c.name)))).filter(Boolean);\n\n// ---- 3. the pages ----\nconst pageItems = $('Add Opening Pages').all();\nconst openers = pageItems.filter((it) => it.json && ['meet_the_characters', 'todays_adventure'].includes(it.json.page_kind))\n  .sort((a, b) => (a.json.page_number || 0) - (b.json.page_number || 0));\nconst comic = pageItems.filter((it) => it.json && Array.isArray(it.json.panels) && it.json.panels.length)\n  .sort((a, b) => (a.json.page_number || 0) - (b.json.page_number || 0));\nif (!comic.length) throw new Error(`No comic pages with \"panels\" in \"${PAGES_NODE}\".`);\n\nconst cropById = new Map();\nfor (const it of $('Crop Comic Panels').all()) { if (it.json && it.json.panel_id) cropById.set(String(it.json.panel_id), it); }\nif (!cropById.size) throw new Error(`No panel pictures found in \"${CROPS_NODE}\".`);\n\nconst scenes = [];\n\n// opening pages: the whole page picture + one voice line per card / sentence\nfor (const it of openers) {\n  const j = it.json;\n  const n = Number(j.page_number);\n  const img = pickImage(it, 'data');\n  if (!img) throw new Error(`No picture for opening page ${n}. \"${PAGES_NODE}\" item has: ${describe(it)}`);\n  const segs = linesOf((l) => l.kind === 'opening' && Number(l.page_number) === n);\n  if (!segs.length) throw new Error(`No voice lines for opening page ${n}. In \"Build Segment TTS Requests\" ADD_OPENING must be true.`);\n  scenes.push({\n    scene_id: `opening_page_${n}`, kind: 'opening', page_kind: j.page_kind,\n    characters_shown: idList(j.characters_shown),\n    panels: [{ image_b64: await b64Of(img, `picture of opening page ${n}`) }],\n    segments: segs.map((l, k) => ({ seg_id: `open${n}_${k}`, speaker: l.speaker, text: l.text, audio_b64: l.audio_b64 })),\n  });\n}\n\n// comic pages = story scenes: clean panel pictures + the voice lines of that page\nlet chapterNo = 0;\nconst sceneByPage = new Map();\nfor (const pg of comic) {\n  const j = pg.json;\n  const pgNo = Number(j.page_number);\n  const panels = await mapLimit(j.panels, 6, async (pn) => {\n    const crop = cropById.get(String(pn.panel_id));\n    if (!crop) throw new Error(`No picture for panel ${pn.panel_id} (page ${pgNo}) in \"Crop Comic Panels\".`);\n    const img = pickImage(crop, 'panel_image');\n    if (!img) throw new Error(`Panel ${pn.panel_id}: no image in \"Crop Comic Panels\". It has: ${describe(crop)}`);\n    const c = crop.json;\n    return {\n      panel_id: String(pn.panel_id),\n      image_b64: await b64Of(img, `picture of panel ${pn.panel_id}`),\n      panel_type: c.panel_type || null,\n      heads: (c.heads_in_crop || []).map((h) => ({ ...h, id: known(h.id) })),\n      characters: idList(c.characters),\n      dialogue: (c.dialogue || []).map((d) => ({ character_id: known(d.character_id), text: clean(d.text) })),\n      speaker_side: c.speaker_side == null ? null : c.speaker_side,\n      head_y: c.head_y == null ? null : c.head_y,\n    };\n  });\n  const segs = linesOf((l) => l.kind === 'panel' && Number(l.page_number) === pgNo);\n  if (!segs.length) throw new Error(`No voice lines for comic page ${pgNo}.`);\n  chapterNo += 1;\n  const storyScene = {\n    scene_id: `scene_${chapterNo}`, kind: 'story', title: clean(j.page_title), panels,\n    segments: segs.map((l, k) => ({ seg_id: `${l.panel_id}_${k}`, panel_id: String(l.panel_id), speaker: known(l.speaker) || 'narrator', text: l.text, audio_b64: l.audio_b64 })),\n  };\n  scenes.push(storyScene);\n  sceneByPage.set(pgNo, storyScene);\n}\n\n// \"pause and think\" card: shown after the scene that has the decision point\nconst thinkLine = lines.find((l) => l.kind === 'think');\nif (thinkLine && sceneByPage.has(Number(thinkLine.page_number))) {\n  const dp = safe(() => $('Validation2').first().json.data.scenes.find((s) => s.decision_point && s.decision_point.has_decision && clean(s.decision_point.question)).decision_point, null);\n  if (dp) {\n    sceneByPage.get(Number(thinkLine.page_number)).think = {\n      question: clean(dp.question),\n      choices: (dp.choices || []).slice(0, 3).map((c) => ({ text: clean(c.text), correct: !!c.is_correct })),\n      audio_b64: thinkLine.audio_b64,\n    };\n  }\n}\n\n// ---- 4. cover, lesson card, closing question ----\nconst plan = safe(() => $('Validation').first().json.data, {}) || {};\nconst topic = clean(plan.topic) || safe(() => clean($('Input').first().json.topic), '');\nconst title = clean(TITLE_OVERRIDE) || clean(plan.title) || topic || 'Our Story';\nconst age = clean(plan.target_age).replace(/\\s*[-\\u2013]\\s*/, '\\u2013');\nconst concepts = (Array.isArray(plan.educational_concepts) ? plan.educational_concepts : []).map(clean).filter(Boolean).slice(0, 4);\nconst kicker = clean(COVER_KICKER) || (topic && topic.length <= 36 && lc(topic) !== lc(title) ? `A story about ${topic}` : 'A comic story');\n\nconst payload = {\n  title,\n  cover: { kicker, subtitle: age ? `For ages ${age}` : '', chips: concepts },\n  characters,\n  scenes,\n};\nconst coverLine = lines.find((l) => l.kind === 'cover');\nif (coverLine) payload.cover.audio_b64 = coverLine.audio_b64;\nconst recapLine = lines.find((l) => l.kind === 'recap');\nif (recapLine) payload.recap = { heading: \"Let's Remember\", text: recapLine.text, audio_b64: recapLine.audio_b64 };\nconst closingLine = lines.find((l) => l.kind === 'closing');\nif (closingLine) payload.closing = { heading: 'Your Turn', text: closingLine.text, audio_b64: closingLine.audio_b64 };\nif (Object.keys(OPTIONS).length) payload.options = OPTIONS;\n\nconst body = Buffer.from(JSON.stringify(payload));\nconst binary = await self.helpers.prepareBinaryData(body, 'video_payload.json', 'application/json');\nreturn [{\n  json: {\n    title, scenes: scenes.length, panels: scenes.reduce((n, s) => n + s.panels.length, 0), voice_lines: lines.length,\n    payload_mb: Math.round(body.length / 1e5) / 10, characters: Object.keys(characters),\n  },\n  binary: { payload: binary },\n}];"
}
```

### 78. Render Video

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4}`
- **Configured input** Validate Story Quiz [main 0 -> 0]
- **Configured output** SS Build Uploads [main 0 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Video Payload
- **Actual output** JSON keys characters, panels, payload_mb, scenes, title, voice_lines · binary payload, video · executions 1299
- **Finding** Existing HTTP timeout is 30 minutes. Asha and Mina rendered in previous website tests. A render-only replay after terminal failure has no independently verified durable checkpoint.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "http://veloura-renderer-main:5001/render",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": [
      {
        "name": "Content-Type",
        "value": "application/json"
      }
    ]
  },
  "sendBody": true,
  "contentType": "binaryData",
  "inputDataFieldName": "payload",
  "options": {
    "response": {
      "response": {
        "responseFormat": "file",
        "outputPropertyName": "video"
      }
    },
    "timeout": 1800000
  }
}
```

### 79. Pause for Vision

- **Type and execution settings** `n8n-nodes-base.wait` · `{"typeVersion": 1.1}`
- **Configured input** Still Checking? [main 0 -> 0]
- **Configured output** Check Pictures [main 0 -> 0]
- **Expected input** Current item stream plus configured duration
- **Expected output** Saved item stream resumes on the main port.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Still Checking?
- **Actual output** JSON keys _any_pending, _any_retry, _attempt, _check_note, _loops, _problems, _status, _vision_waited, _wait_seconds, characters, decision_evidence_visible, educational_concept, isArtificialRecoveredEventItem, location, scene_id, scene_number, title · binary image · executions 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "amount": "={{ Number($json._wait_seconds) }}",
  "unit": "seconds"
}
```

### 80. StorySpark Webhook

- **Type and execution settings** `n8n-nodes-base.webhook` · `{"typeVersion": 2.1}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** Input [main 0 -> 0]
- **Expected input** Authenticated production POST and request envelope
- **Expected output** Webhook item with body and request metadata.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** JSON keys body, executionMode, headers, isArtificialRecoveredEventItem, params, query, webhookUrl · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1313, 1316, 1318, 1321, 1323, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "httpMethod": "POST",
  "path": "storyspark-generate",
  "authentication": "headerAuth",
  "options": {},
  "responseMode": "onReceived"
}
```

### 81. SS Progress: planning started

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Input [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Input
- **Actual output** JSON keys isArtificialRecoveredEventItem · binary none recorded · executions 1295, 1297, 1299, 1301, 1302, 1305, 1307, 1310, 1313, 1316, 1318, 1321, 1323, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['planning', 'started', 'Planning the story']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 82. SS Progress: plan ready

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Validation1 [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Validation1
- **Actual output** JSON keys isArtificialRecoveredEventItem · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['planning', 'completed', 'Story plan ready'], ['characters', 'started', 'Designing the characters'], ['script', 'started', 'Writing the scenes']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 83. SS Progress: characters ready

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Build Character Reference Map [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Build Character Reference Map
- **Actual output** JSON keys isArtificialRecoveredEventItem · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1316, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['characters', 'completed', 'Characters ready']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 84. SS Progress: script ready

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Final Report [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Final Report
- **Actual output** JSON keys isArtificialRecoveredEventItem · binary none recorded · executions 1295, 1299, 1301, 1302, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['script', 'completed', 'Scenes written']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 85. SS Progress: drawing scenes

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Split Scenes [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Split Scenes
- **Actual output** JSON keys isArtificialRecoveredEventItem · binary none recorded · executions 1295, 1299, 1301, 1302, 1305, 1307, 1310, 1327, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['images', 'started', 'Drawing the scenes']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 86. SS Progress: scenes drawn

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Verify All Scenes Generated [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Verify All Scenes Generated
- **Actual output** JSON keys none recorded · binary none recorded · executions 1295, 1299, 1310
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['images', 'completed', 'Scene pictures ready']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 87. SS Progress: comic started

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Merge Images + Narration [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Merge Images + Narration
- **Actual output** JSON keys none recorded · binary none recorded · executions 1295, 1299, 1310
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['comic', 'started', 'Building the comic pages']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 88. SS Progress: pages ready

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Add Opening Pages [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Add Opening Pages
- **Actual output** JSON keys none recorded · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['comic', 'completed', 'Comic pages ready'], ['narration', 'started', 'Recording the narration']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 89. SS Progress: narration ready

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Piper Segment TTS [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Piper Segment TTS
- **Actual output** JSON keys none recorded · binary none recorded · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark progress report. Side branch: never fails the run.\nconst EVENTS = [['narration', 'completed', 'Narration ready'], ['video', 'started', 'Rendering the video']];\nlet ctx = null;\ntry { ctx = $('Input').first().json; } catch (e) { ctx = null; }\nif (!ctx || !ctx.job_id || !ctx.callback_base_url || !ctx.callback_token) return [];\nfor (const [stage, state, message] of EVENTS) {\n  try {\n    await this.helpers.httpRequest({\n      method: 'POST',\n      url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n      headers: { Authorization: `Bearer ${ctx.callback_token}` },\n      body: { stage, state, message, n8n_execution_id: String($execution.id) },\n      json: true,\n      timeout: 10000,\n    });\n  } catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n}\nreturn [];"
}
```

### 90. SS Build Uploads

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Render Video [main 0 -> 0]
- **Configured output** SS Upload File [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Render Video
- **Actual output** JSON keys content_type, index, kind · binary file · executions 1299
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark: collect every file that must be stored, one item per file.\nconst ctx = $('Input').first().json;\nif (!ctx.job_id) return [];   // manual run (no StorySpark job): nothing to store\n\n// Render Video finished: tell StorySpark (informational, never fails the run)\ntry {\n  await this.helpers.httpRequest({\n    method: 'POST', url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/progress`,\n    headers: { Authorization: `Bearer ${ctx.callback_token}` },\n    body: { stage: 'video', state: 'completed', message: 'Video ready, saving files', n8n_execution_id: String($execution.id) },\n    json: true, timeout: 10000,\n  });\n} catch (e) { console.log('StorySpark progress not delivered:', (e && (e.httpCode || e.code)) || 'error'); }\n\nconst video = ($input.first() || {}).binary && $input.first().binary.video;\nif (!video) throw new Error('StorySpark: Render Video returned no video file.');\n\nconst byNumber = (a, b) => (Number(a.json.page_number) || 0) - (Number(b.json.page_number) || 0);\nconst pages = $('Add Opening Pages').all();\nconst INTRO = ['meet_the_characters', 'todays_adventure'];\nconst unknown = pages.filter((p) => !INTRO.includes(p.json.page_kind) && p.json.page_kind !== 'comic');\nif (unknown.length) throw new Error('StorySpark: unknown page_kind \"' + unknown[0].json.page_kind + '\" in Add Opening Pages.');\nconst intro = pages.filter((p) => INTRO.includes(p.json.page_kind)).sort(byNumber);\nconst story = pages.filter((p) => p.json.page_kind === 'comic').sort(byNumber);\nif (!story.length) throw new Error('StorySpark: no story pages found in Add Opening Pages.');\nfor (const p of pages) if (!p.binary || !p.binary.data) throw new Error('StorySpark: page ' + p.json.page_number + ' has no picture.');\n\nconst scenes = $('Verify All Scenes Generated').all().filter((i) => i.binary && i.binary.image)\n  .map((i, idx) => ({ n: Number.isInteger(Number(i.json.scene_number)) && Number(i.json.scene_number) > 0 ? Number(i.json.scene_number) : idx + 1, bin: i.binary.image }))\n  .sort((a, b) => a.n - b.n);\nif (new Set(scenes.map((s) => s.n)).size !== scenes.length) throw new Error('StorySpark: duplicate scene numbers.');\nconst imgType = (b) => (/^image\\/(jpeg|png|webp)$/.test(b.mimeType || '') ? b.mimeType : 'image/jpeg');\n\nconst out = [];\nintro.forEach((p, i) => out.push({ json: { kind: 'intro_page', index: i + 1, content_type: 'image/jpeg' }, binary: { file: p.binary.data } }));\nstory.forEach((p, i) => out.push({ json: { kind: 'comic_page', index: i + 1, content_type: 'image/jpeg' }, binary: { file: p.binary.data } }));\nscenes.forEach((s) => out.push({ json: { kind: 'scene_image', index: s.n, content_type: imgType(s.bin) }, binary: { file: s.bin } }));\nout.push({ json: { kind: 'video', index: 0, content_type: 'video/mp4' }, binary: { file: video } });\nreturn out;"
}
```

### 91. SS Upload File

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4, "retryOnFail": true, "waitBetweenTries": 3000}`
- **Configured input** SS Build Uploads [main 0 -> 0]
- **Configured output** SS Finish [main 0 -> 0]
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** SS Build Uploads
- **Actual output** JSON keys content_type, index, kind, size_bytes · binary none recorded · executions 1299
- **Finding** One callback per binary asset. Replayed upload and cross-attempt idempotency should be exercised against the real API before claiming recovery.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "PUT",
  "url": "={{ $('Input').first().json.callback_base_url }}/api/internal/n8n/jobs/{{ $('Input').first().json.job_id }}/assets/{{ $json.kind }}?index={{ $json.index }}",
  "sendHeaders": true,
  "headerParameters": {
    "parameters": [
      {
        "name": "Authorization",
        "value": "={{ 'Bearer ' + $('Input').first().json.callback_token }}"
      },
      {
        "name": "Content-Type",
        "value": "={{ $json.content_type }}"
      }
    ]
  },
  "sendBody": true,
  "contentType": "binaryData",
  "inputDataFieldName": "file",
  "options": {
    "timeout": 900000
  }
}
```

### 92. SS Finish

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** SS Upload File [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input, SS Build Uploads, Validate Story Quiz, Validation, Verify All Scenes Generated
- **Actual input source** SS Upload File
- **Actual output** JSON keys job_id, saved, status · binary none recorded · executions 1299
- **Finding** The final completion callback is the delivery boundary. Deployment needs correlation between the saved content and uploaded binary assets.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// StorySpark: every file is stored; now mark the job complete and hand over the story text.\nconst ctx = $('Input').first().json;\nconst stored = $input.all().map((i) => i.json);\nconst planned = $('SS Build Uploads').all().map((i) => i.json);\nif (stored.length !== planned.length) throw new Error(`StorySpark: only ${stored.length} of ${planned.length} files were stored.`);\nfor (const p of planned) {\n  if (!stored.some((s) => s.kind === p.kind && Number(s.index) === Number(p.index))) throw new Error(`StorySpark: ${p.kind} ${p.index} was not confirmed by the server.`);\n}\n\nconst safe = (fn, fallback) => { try { return fn(); } catch (e) { return fallback; } };\nconst plan = safe(() => $('Validation').first().json.data || {}, {});\nconst text = (v) => (typeof v === 'string' ? v : '');\nconst content = {\n  quiz: safe(() => $('Validate Story Quiz').first().json.quiz, null),\n  curiosity_question: text(plan.adventure_question),\n  final_answer: text(plan.final_answer),\n  key_facts: Array.isArray(plan.key_facts) ? plan.key_facts.map(text) : [],\n  learning_objectives: Array.isArray(plan.learning_objectives) ? plan.learning_objectives.map(text) : [],\n  characters: (Array.isArray(plan.characters_needed) ? plan.characters_needed : []).map((c) => ({ name: text(c.name), role: text(c.role), description: text(c.description) })),\n};\nconst visualWarnings = safe(() => $('Verify All Scenes Generated').all()\n  .filter(({json}) => ['accepted_unchecked','accepted_with_problems'].includes(json._status))\n  .map(({json}) => {\n    const issues = (json._problems || []).map(p => p.detail || [p.type, p.id].filter(Boolean).join(' '));\n    return 'Visual review: scene ' + json.scene_number + ' — ' +\n      (issues.join('; ') || json._check_note || 'unverified').slice(0, 250);\n  }), []);\nconst body = {\n  warnings: visualWarnings,\n  scene_count: planned.filter((p) => p.kind === 'scene_image').length,\n  page_count: planned.filter((p) => p.kind === 'comic_page').length,\n  content,\n};\nconst res = await this.helpers.httpRequest({\n  method: 'POST', url: `${ctx.callback_base_url}/api/internal/n8n/jobs/${ctx.job_id}/complete`,\n  headers: { Authorization: `Bearer ${ctx.callback_token}` }, body, json: true, timeout: 30000,\n});\nreturn [{ json: { saved: true, job_id: ctx.job_id, status: res && res.status } }];"
}
```

### 93. SS Error Trigger

- **Type and execution settings** `n8n-nodes-base.errorTrigger` · `{"typeVersion": 1}`
- **Configured input** Trigger, linked service or no inbound edge.
- **Configured output** SS Report Failure [main 0 -> 0]
- **Expected input** n8n error workflow event
- **Expected output** Execution and workflow failure metadata.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** JSON keys execution, workflow · binary none recorded · executions 1296, 1298
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{}
```

### 94. SS Report Failure

- **Type and execution settings** `n8n-nodes-base.httpRequest` · `{"typeVersion": 4.4}`
- **Configured input** SS Error Trigger [main 0 -> 0]
- **Configured output** Terminal or unconnected port.
- **Expected input** Current item JSON and configured request fields, or required input binary
- **Expected output** Configured response envelope, status/error branch or named file binary.
- **Credential reference types** httpHeaderAuth
- **Expression references** No literal cross-node selector found.
- **Actual input source** SS Error Trigger
- **Actual output** JSON keys attempt, created_at, current_stage, error, finished_at, id, last_update_at, message, stages, stages_completed, stages_total, started_at, status, step, total_steps · binary none recorded · executions 1296, 1298
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "method": "POST",
  "url": "http://host.docker.internal:8000/api/internal/n8n/executions/fail",
  "authentication": "genericCredentialType",
  "genericAuthType": "httpHeaderAuth",
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={{ JSON.stringify({ execution_id: String($json.execution.id), node: $json.execution.lastNodeExecuted || '', message: /your output has been flagged/i.test(JSON.stringify([$json.execution.error?.description, $json.execution.error?.message, $json.execution.error?.messages])) ? 'image_provider_moderation' : ($json.execution.error?.message || '') }) }}",
  "options": {
    "timeout": 15000
  }
}
```

### 95. Groq Recovery - character bible

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Basic LLM Chain1 [main 1 -> 0]
- **Configured output** Wait for Groq - character bible [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Basic LLM Chain1
- **Actual output** JSON keys _groqWaitSeconds, data, isArtificialRecoveredEventItem, status · binary none recorded · executions 1301, 1305, 1310, 1329
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// This function is embedded in both n8n recovery nodes by configure-recovery.py.\nfunction recovery(error, retryIndex, random = Math.random, now = Date.now()) {\n  const details = [];\n  const pending = [error];\n  const visited = new Set();\n  const headers = {};\n  let status;\n  while (pending.length && visited.size < 24) {\n    const entry = pending.shift();\n    if (typeof entry === \"string\") {\n      details.push(entry.slice(0, 2000));\n      continue;\n    }\n    if (!entry || typeof entry !== \"object\" || visited.has(entry)) continue;\n    visited.add(entry);\n    for (const key of [\"statusCode\", \"httpCode\", \"status\", \"code\"]) {\n      const candidate = Number(entry[key]);\n      if (Number.isInteger(candidate) && candidate >= 400 && candidate <= 599) {\n        status ??= candidate;\n      }\n    }\n    for (const [key, value] of Object.entries(entry.headers || {})) {\n      headers[key.toLowerCase()] ??= Array.isArray(value) ? value[0] : value;\n    }\n    for (const key of [\"message\", \"description\", \"error\", \"cause\", \"response\", \"body\", \"code\"]) {\n      if (entry[key] != null) pending.push(entry[key]);\n    }\n  }\n  const message = details.join(\" \");\n  const isRateLimit = status === 429 || (\n    status == null && /\\b429\\b|rate.limit|too many requests|receiving too many requests/i.test(message)\n  );\n  const temporary = isRateLimit || [500, 502, 503, 504].includes(status) ||\n    (status == null && /ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|timed?\\s*out/i.test(message));\n  if (!temporary) return { kind: \"fatal\", status };\n\n  const raw = headers[\"retry-after\"];\n  const date = typeof raw === \"string\" && /GMT$/i.test(raw) ? Date.parse(raw) : NaN;\n  const headerSeconds = Number.isFinite(date) ? (date - now) / 1000 : Number(raw);\n  const messageDelay = message.match(/\\b(?:try again in|retry after)\\s*(?:(\\d+(?:\\.\\d+)?)h\\s*)?(?:(\\d+(?:\\.\\d+)?)m(?!s)\\s*)?(?:(\\d+(?:\\.\\d+)?)s\\b)?/i);\n  const hinted = messageDelay\n    ? 3600 * Number(messageDelay[1] || 0) + 60 * Number(messageDelay[2] || 0) + Number(messageDelay[3] || 0)\n    : 0;\n  const dailyExhausted = isRateLimit && (\n    String(headers[\"x-ratelimit-remaining-requests\"]) === \"0\" ||\n    /\\bRPD\\b|\\bTPD\\b|requests per day|tokens per day|daily quota/i.test(message)\n  );\n  const floor = Math.max(Number.isFinite(headerSeconds) ? headerSeconds : 0, hinted);\n  if (dailyExhausted || floor > 180) {\n    return { kind: \"quota\", status: isRateLimit ? 429 : status };\n  }\n  if (retryIndex >= 3) return { kind: \"exhausted\", status: isRateLimit ? 429 : status };\n  const base = Math.max(floor, Math.min(60, 8 * (2 ** retryIndex)));\n  return { kind: \"retry\", waitSeconds: Math.ceil(base + 2 * random()) };\n}\n\nconst result = recovery($input.first().json, $runIndex);\nif (result.kind !== 'retry') {\n  throw new Error(`Character bible request failed (${result.kind}${result.status ? ', HTTP ' + result.status : ''}).`);\n}\nconst source = $('Validation').first();\nreturn [{ ...source, json: { ...source.json, _groqWaitSeconds: result.waitSeconds }, pairedItem: { item: 0 } }];\n"
}
```

### 96. Wait for Groq - character bible

- **Type and execution settings** `n8n-nodes-base.wait` · `{"typeVersion": 1.1}`
- **Configured input** Groq Recovery - character bible [main 0 -> 0]
- **Configured output** Basic LLM Chain1 [main 0 -> 0]
- **Expected input** Current item stream plus configured duration
- **Expected output** Saved item stream resumes on the main port.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Groq Recovery - character bible
- **Actual output** JSON keys _groqWaitSeconds, data, isArtificialRecoveredEventItem, status · binary none recorded · executions 1301, 1305, 1310, 1329
- **Finding** 1301 is marked crashed while this wait was the last recorded node. The underlying restart, resource or runner cause could not be established.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "resume": "timeInterval",
  "amount": "={{ $json._groqWaitSeconds }}",
  "unit": "seconds"
}
```

### 97. Track Groq request - comic planner

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Build Comic Planner Request [main 0 -> 0], Wait for Groq - comic planner [main 0 -> 0]
- **Configured output** Comic Panel Planner [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Build Comic Planner Request
- **Actual output** JSON keys attempt, body, mode, scene_contexts · binary none recorded · executions 1310
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "return $input.all();"
}
```

### 98. Groq Recovery - comic planner

- **Type and execution settings** `CUSTOM.comicRecovery` · `{"typeVersion": 1}`
- **Configured input** Comic Panel Planner [main 0 -> 0], Comic Panel Planner [main 1 -> 0]
- **Configured output** Retry Groq - comic planner? [main 0 -> 0]
- **Expected input** Comic provider HTTP envelope and tracked input
- **Expected output** Comic choices, retry scheduling fields, or terminal error.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** Comic Panel Planner
- **Actual output** JSON keys none recorded · binary none recorded · executions 1310
- **Finding** 1310 disconnected the task runner. The previous fix moved this recovery into a native node and the active runtime regression still needs a controlled real HTTP fault.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "// This function is embedded in both n8n recovery nodes by configure-recovery.py.\nfunction recovery(error, retryIndex, random = Math.random, now = Date.now()) {\n  const details = [];\n  const pending = [error];\n  const visited = new Set();\n  const headers = {};\n  let status;\n  while (pending.length && visited.size < 24) {\n    const entry = pending.shift();\n    if (typeof entry === \"string\") {\n      details.push(entry.slice(0, 2000));\n      continue;\n    }\n    if (!entry || typeof entry !== \"object\" || visited.has(entry)) continue;\n    visited.add(entry);\n    for (const key of [\"statusCode\", \"httpCode\", \"status\", \"code\"]) {\n      const candidate = Number(entry[key]);\n      if (Number.isInteger(candidate) && candidate >= 400 && candidate <= 599) {\n        status ??= candidate;\n      }\n    }\n    for (const [key, value] of Object.entries(entry.headers || {})) {\n      headers[key.toLowerCase()] ??= Array.isArray(value) ? value[0] : value;\n    }\n    for (const key of [\"message\", \"description\", \"error\", \"cause\", \"response\", \"body\", \"code\"]) {\n      if (entry[key] != null) pending.push(entry[key]);\n    }\n  }\n  const message = details.join(\" \");\n  const isRateLimit = status === 429 || (\n    status == null && /\\b429\\b|rate.limit|too many requests|receiving too many requests/i.test(message)\n  );\n  const temporary = isRateLimit || [500, 502, 503, 504].includes(status) ||\n    (status == null && /ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|timed?\\s*out/i.test(message));\n  if (!temporary) return { kind: \"fatal\", status };\n\n  const raw = headers[\"retry-after\"];\n  const date = typeof raw === \"string\" && /GMT$/i.test(raw) ? Date.parse(raw) : NaN;\n  const headerSeconds = Number.isFinite(date) ? (date - now) / 1000 : Number(raw);\n  const messageDelay = message.match(/\\b(?:try again in|retry after)\\s*(?:(\\d+(?:\\.\\d+)?)h\\s*)?(?:(\\d+(?:\\.\\d+)?)m(?!s)\\s*)?(?:(\\d+(?:\\.\\d+)?)s\\b)?/i);\n  const hinted = messageDelay\n    ? 3600 * Number(messageDelay[1] || 0) + 60 * Number(messageDelay[2] || 0) + Number(messageDelay[3] || 0)\n    : 0;\n  const dailyExhausted = isRateLimit && (\n    String(headers[\"x-ratelimit-remaining-requests\"]) === \"0\" ||\n    /\\bRPD\\b|\\bTPD\\b|requests per day|tokens per day|daily quota/i.test(message)\n  );\n  const floor = Math.max(Number.isFinite(headerSeconds) ? headerSeconds : 0, hinted);\n  if (dailyExhausted || floor > 180) {\n    return { kind: \"quota\", status: isRateLimit ? 429 : status };\n  }\n  if (retryIndex >= 3) return { kind: \"exhausted\", status: isRateLimit ? 429 : status };\n  const base = Math.max(floor, Math.min(60, 8 * (2 ** retryIndex)));\n  return { kind: \"retry\", waitSeconds: Math.ceil(base + 2 * random()) };\n}\n\nconst item = $input.first();\nconst response = item.json;\nconst status = Number(response.statusCode);\nif (status >= 200 && status < 300) {\n  return [{ json: response.body, pairedItem: { item: 0 } }];\n}\nconst request = $('Track Groq request - comic planner').itemMatching(0).json;\nconst retryIndex = request._groqRetryIndex || 0;\nconst result = recovery(response, retryIndex);\nif (result.kind !== 'retry') {\n  throw new Error(`Comic planner request failed (${result.kind}${result.status ? ', HTTP ' + result.status : ''}).`);\n}\nreturn [{ json: { ...request, _groqRetryIndex: retryIndex + 1,\n  _groqWaitSeconds: result.waitSeconds, _groqRetryRequested: true }, pairedItem: { item: 0 } }];\n"
}
```

### 99. Retry Groq - comic planner?

- **Type and execution settings** `n8n-nodes-base.if` · `{"typeVersion": 2.2}`
- **Configured input** Groq Recovery - comic planner [main 0 -> 0]
- **Configured output** Wait for Groq - comic planner [main 0 -> 0], Panel JSON Validation [main 1 -> 0]
- **Expected input** Incoming item evaluated by configured conditions
- **Expected output** Original item on true or false output.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** No execution payload retained.
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "conditions": {
    "options": {
      "caseSensitive": true,
      "leftValue": "",
      "typeValidation": "strict",
      "version": 2
    },
    "conditions": [
      {
        "id": "df2165c9-a5c5-4855-b89e-be24792f716c",
        "leftValue": "={{ $json._groqRetryRequested === true }}",
        "operator": {
          "type": "boolean",
          "operation": "true",
          "singleValue": true
        }
      }
    ],
    "combinator": "and"
  },
  "options": {}
}
```

### 100. Wait for Groq - comic planner

- **Type and execution settings** `n8n-nodes-base.wait` · `{"typeVersion": 1.1}`
- **Configured input** Retry Groq - comic planner? [main 0 -> 0]
- **Configured output** Track Groq request - comic planner [main 0 -> 0]
- **Expected input** Current item stream plus configured duration
- **Expected output** Saved item stream resumes on the main port.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** No execution payload retained.
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "resume": "timeInterval",
  "amount": "={{ $json._groqWaitSeconds }}",
  "unit": "seconds"
}
```

### 101. Build Story Quiz

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Build Video Payload [main 0 -> 0]
- **Configured output** Validate Story Quiz [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** No execution payload retained.
- **Finding** Scene evidence gates image attachments. Existing code caps activities and accepts the legacy planner data shape.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "function clean(value, limit) {\n  return typeof value === \"string\" ? value.replace(/\\s+/g, \" \").trim().slice(0, limit) : \"\";\n}\n\nfunction createQuiz(plan, scenes, seed) {\n  const activities = [];\n  let offset = Array.from(String(seed || plan.title || \"\")).reduce((sum, letter) => sum + letter.codePointAt(0), 0);\n  function branch(point, mode, setup, sceneNumber) {\n    if (!point || !Array.isArray(point.choices)) return;\n    const question = clean(point.question, 240);\n    const choices = point.choices.map((choice) => ({\n      text: clean(choice?.text, 180), right: choice?.is_correct === true,\n      consequence: clean(choice?.consequence, 300),\n    }));\n    if (!question || choices.length < 2 || choices.length > 4 || choices.some((choice) => !choice.text)) return;\n    if (new Set(choices.map((choice) => choice.text.toLowerCase())).size !== choices.length) return;\n    if (choices.filter((choice) => choice.right).length !== 1) return;\n    if (activities.some((activity) => activity.prompt.toLowerCase() === question.toLowerCase())) return;\n    if (mode === \"transfer\" && (!setup || choices.some((choice) => !choice.consequence) ||\n        activities.some((activity) => activity.setup?.toLowerCase() === setup.toLowerCase()))) return;\n    const shift = offset++ % choices.length;\n    const ordered = [...choices.slice(shift), ...choices.slice(0, shift)];\n    const answerIndex = ordered.findIndex((choice) => choice.right);\n    activities.push({\n      kind: \"branch\", mode, prompt: question, setup, ...(sceneNumber ? { scene_number: sceneNumber } : {}),\n      options: ordered.map((choice) => choice.text), consequences: ordered.map((choice) => choice.consequence),\n      answer_index: answerIndex, hint: clean(point.hint, 220) || \"Think about what helped in the story.\",\n      feedback: clean(point.explanation || point.reason, 400) || `In the story, the best choice was: ${ordered[answerIndex].text}`,\n    });\n    if (mode === \"transfer\") activities.at(-1).feedback = ordered[answerIndex].consequence;\n  }\n  for (const scene of scenes) {\n    if (!scene?.decision_point?.has_decision) continue;\n    const num = Number(scene.scene_number);\n    branch(scene.decision_point, \"practice\", clean(scene.title || scene.location, 180),\n      Number.isInteger(num) && num >= 1 && num <= 40 ? num : null);\n    if (activities.length === 2) break;\n  }\n  if (!activities.length) {\n    const events = [];\n    const orderedScenes = [...scenes].sort((a, b) => Number(a?.scene_number) - Number(b?.scene_number));\n    for (const scene of orderedScenes) {\n      const text = clean(scene?.story_action || scene?.title, 180);\n      if (text && !events.some((event) => event.toLowerCase() === text.toLowerCase())) events.push(text);\n      if (events.length === 3) break;\n    }\n    if (events.length >= 2) {\n      branch({\n        question: \"Which of these events happened first?\",\n        hint: \"Think back to the beginning of the story.\",\n        choices: events.map((text, index) => ({\n          text, is_correct: index === 0,\n          consequence: index === 0 ? \"That happened before the other events.\" : \"That happened later in the story.\",\n        })),\n      }, \"practice\", \"Put yourself back at the start of the story.\", null);\n    }\n  }\n  // Older plans stored a single challenge.\n  const challenges = plan.post_story_challenge;\n  for (const transfer of (Array.isArray(challenges) ? challenges.slice(0, 4) : [challenges])) {\n    branch(transfer, \"transfer\", clean(transfer?.setup, 180), null);\n  }\n  const lesson = clean(plan.final_answer, 400);\n  if (!activities.length && lesson) {\n    activities.push({ kind: \"reflect\", prompt: \"When could you use what you learned in this story? Think of one example and tell someone.\",\n      feedback: lesson });\n  }\n  return activities.length ? { version: 1, activities } : null;\n}\n\nfunction validQuiz(quiz) {\n  if (quiz === null) return true;\n  const short = (value, limit) => typeof value === \"string\" && value.trim() === value && value.length > 0 && value.length <= limit;\n  return quiz?.version === 1 && Array.isArray(quiz.activities) && quiz.activities.length > 0 &&\n    quiz.activities.length <= 6 && quiz.activities.every((activity) => {\n      if (!short(activity?.prompt, 240) || !short(activity.feedback, 400)) return false;\n      if (activity.kind === \"recall\" || activity.kind === \"reflect\") return true;\n      if (activity.kind === \"branch\" && (\n        ![\"practice\", \"transfer\"].includes(activity.mode) || !short(activity.hint, 220) ||\n        typeof activity.setup !== \"string\" || activity.setup.length > 180 ||\n        !Array.isArray(activity.consequences) || activity.consequences.length !== activity.options?.length ||\n        activity.consequences.some((value) => typeof value !== \"string\" || value.length > 300) ||\n        (activity.mode === \"transfer\" && (!activity.setup || activity.consequences.some((value) => !value)))\n      )) return false;\n      return [\"choice\", \"branch\"].includes(activity.kind) && Array.isArray(activity.options) && activity.options.length >= 2 &&\n        activity.options.length <= 4 && activity.options.every((text) => short(text, 180)) &&\n        new Set(activity.options.map((text) => text.toLowerCase())).size === activity.options.length &&\n        Number.isInteger(activity.answer_index) && activity.answer_index >= 0 &&\n        activity.answer_index < activity.options.length;\n    });\n}\n\nconst item = $input.first();\nconst plan = $('Validation').first().json.data || {};\nconst scenes = $('Validation2').first().json.data?.scenes;\nconst quiz = createQuiz(plan, Array.isArray(scenes) ? scenes : [], $('Input').first().json.story_id);\nlet verifiedScenes = [];\ntry { verifiedScenes = $('Verify All Scenes Generated').all(); } catch { /* older or partial execution */ }\nconst visible = new Set(verifiedScenes.filter((scene) => scene.json.decision_evidence_visible === true)\n  .map((scene) => Number(scene.json.scene_number)));\nfor (const activity of quiz?.activities || []) {\n  if (!visible.has(activity.scene_number)) delete activity.scene_number;\n}\nreturn [{ ...item, json: { ...item.json, quiz }, pairedItem: { item: 0 } }];\n"
}
```

### 102. Validate Story Quiz

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Build Story Quiz [main 0 -> 0]
- **Configured output** Render Video [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** No execution payload retained.
- **Finding** Validates the optional quiz payload and nulls invalid quiz output. Otherwise generated materials can still finish.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "function clean(value, limit) {\n  return typeof value === \"string\" ? value.replace(/\\s+/g, \" \").trim().slice(0, limit) : \"\";\n}\n\nfunction createQuiz(plan, scenes, seed) {\n  const activities = [];\n  let offset = Array.from(String(seed || plan.title || \"\")).reduce((sum, letter) => sum + letter.codePointAt(0), 0);\n  function branch(point, mode, setup, sceneNumber) {\n    if (!point || !Array.isArray(point.choices)) return;\n    const question = clean(point.question, 240);\n    const choices = point.choices.map((choice) => ({\n      text: clean(choice?.text, 180), right: choice?.is_correct === true,\n      consequence: clean(choice?.consequence, 300),\n    }));\n    if (!question || choices.length < 2 || choices.length > 4 || choices.some((choice) => !choice.text)) return;\n    if (new Set(choices.map((choice) => choice.text.toLowerCase())).size !== choices.length) return;\n    if (choices.filter((choice) => choice.right).length !== 1) return;\n    if (activities.some((activity) => activity.prompt.toLowerCase() === question.toLowerCase())) return;\n    if (mode === \"transfer\" && (!setup || choices.some((choice) => !choice.consequence) ||\n        activities.some((activity) => activity.setup?.toLowerCase() === setup.toLowerCase()))) return;\n    const shift = offset++ % choices.length;\n    const ordered = [...choices.slice(shift), ...choices.slice(0, shift)];\n    const answerIndex = ordered.findIndex((choice) => choice.right);\n    activities.push({\n      kind: \"branch\", mode, prompt: question, setup, ...(sceneNumber ? { scene_number: sceneNumber } : {}),\n      options: ordered.map((choice) => choice.text), consequences: ordered.map((choice) => choice.consequence),\n      answer_index: answerIndex, hint: clean(point.hint, 220) || \"Think about what helped in the story.\",\n      feedback: clean(point.explanation || point.reason, 400) || `In the story, the best choice was: ${ordered[answerIndex].text}`,\n    });\n    if (mode === \"transfer\") activities.at(-1).feedback = ordered[answerIndex].consequence;\n  }\n  for (const scene of scenes) {\n    if (!scene?.decision_point?.has_decision) continue;\n    const num = Number(scene.scene_number);\n    branch(scene.decision_point, \"practice\", clean(scene.title || scene.location, 180),\n      Number.isInteger(num) && num >= 1 && num <= 40 ? num : null);\n    if (activities.length === 2) break;\n  }\n  if (!activities.length) {\n    const events = [];\n    const orderedScenes = [...scenes].sort((a, b) => Number(a?.scene_number) - Number(b?.scene_number));\n    for (const scene of orderedScenes) {\n      const text = clean(scene?.story_action || scene?.title, 180);\n      if (text && !events.some((event) => event.toLowerCase() === text.toLowerCase())) events.push(text);\n      if (events.length === 3) break;\n    }\n    if (events.length >= 2) {\n      branch({\n        question: \"Which of these events happened first?\",\n        hint: \"Think back to the beginning of the story.\",\n        choices: events.map((text, index) => ({\n          text, is_correct: index === 0,\n          consequence: index === 0 ? \"That happened before the other events.\" : \"That happened later in the story.\",\n        })),\n      }, \"practice\", \"Put yourself back at the start of the story.\", null);\n    }\n  }\n  // Older plans stored a single challenge.\n  const challenges = plan.post_story_challenge;\n  for (const transfer of (Array.isArray(challenges) ? challenges.slice(0, 4) : [challenges])) {\n    branch(transfer, \"transfer\", clean(transfer?.setup, 180), null);\n  }\n  const lesson = clean(plan.final_answer, 400);\n  if (!activities.length && lesson) {\n    activities.push({ kind: \"reflect\", prompt: \"When could you use what you learned in this story? Think of one example and tell someone.\",\n      feedback: lesson });\n  }\n  return activities.length ? { version: 1, activities } : null;\n}\n\nfunction validQuiz(quiz) {\n  if (quiz === null) return true;\n  const short = (value, limit) => typeof value === \"string\" && value.trim() === value && value.length > 0 && value.length <= limit;\n  return quiz?.version === 1 && Array.isArray(quiz.activities) && quiz.activities.length > 0 &&\n    quiz.activities.length <= 6 && quiz.activities.every((activity) => {\n      if (!short(activity?.prompt, 240) || !short(activity.feedback, 400)) return false;\n      if (activity.kind === \"recall\" || activity.kind === \"reflect\") return true;\n      if (activity.kind === \"branch\" && (\n        ![\"practice\", \"transfer\"].includes(activity.mode) || !short(activity.hint, 220) ||\n        typeof activity.setup !== \"string\" || activity.setup.length > 180 ||\n        !Array.isArray(activity.consequences) || activity.consequences.length !== activity.options?.length ||\n        activity.consequences.some((value) => typeof value !== \"string\" || value.length > 300) ||\n        (activity.mode === \"transfer\" && (!activity.setup || activity.consequences.some((value) => !value)))\n      )) return false;\n      return [\"choice\", \"branch\"].includes(activity.kind) && Array.isArray(activity.options) && activity.options.length >= 2 &&\n        activity.options.length <= 4 && activity.options.every((text) => short(text, 180)) &&\n        new Set(activity.options.map((text) => text.toLowerCase())).size === activity.options.length &&\n        Number.isInteger(activity.answer_index) && activity.answer_index >= 0 &&\n        activity.answer_index < activity.options.length;\n    });\n}\n\nconst item = $input.first();\nconst quiz = validQuiz(item.json.quiz) ? item.json.quiz : null;\nreturn [{ ...item, json: { ...item.json, quiz, quiz_activity_count: quiz?.activities.length || 0 },\n  pairedItem: { item: 0 } }];\n"
}
```

### 103. Plan retry after provider cooldown

- **Type and execution settings** `n8n-nodes-base.code` · `{"typeVersion": 2}`
- **Configured input** Story Planner [main 1 -> 0]
- **Configured output** Wait before retrying Story Planner [main 0 -> 0]
- **Expected input** Item JSON/binary on incoming ports and referenced node outputs
- **Expected output** The returned n8n item array, JSON and binary fields shown below when retained.
- **Credential reference types** None declared on this node.
- **Expression references** Input
- **Actual input source** Story Planner
- **Actual output** JSON keys none recorded · binary none recorded · executions 1323
- **Finding** Execution 1313 failed to parse tool-call arguments as JSON.
- **Cause and modification** The classifier recognized structured-output format errors but missed the provider’s alternate wording. Route this known parser diagnostic through the existing bounded recovery branch.
- **Validation and status** Parse error, HTTP 429 delay, permanent quota and bad-credentials fixtures. Partially passed. New end-to-end run pending.

**Original parameters and prompt source**

```json
{
  "jsCode": "\nconst input = $input.first().json;\nconst diagnostic = JSON.stringify(input.error ?? input);\nconst limit = /rate.?limit|too many requests|\\b429\\b/i.test(diagnostic);\nconst transient = limit || /output doesn.t fit required format/i.test(diagnostic) || /timed?\\s*out|ECONNRESET|EAI_AGAIN|\\b50[0234]\\b/i.test(diagnostic);\nconst daily = /tokens per day|requests per day|\\b(?:TPD|RPD)\\b/i.test(diagnostic);\nconst hint = diagnostic.match(/(?:try again in|retry after)\\s*(?:(\\d+(?:\\.\\d+)?)m\\s*)?(?:(\\d+(?:\\.\\d+)?)s)/i);\nconst seconds = hint ? 60 * Number(hint[1] || 0) + Number(hint[2]) : 0;\nif (!transient || daily || seconds > 120 || $runIndex >= 3) {\n  throw new Error(limit ? 'Story planning paused because the provider quota is unavailable.' : 'The story planner could not complete its request.');\n}\nreturn [{ json: { ...$('Input').first().json, _plannerWait: Math.ceil(Math.max(seconds + 3, 35 * ($runIndex + 1))) } }];\n"
}
```

### 104. Wait before retrying Story Planner

- **Type and execution settings** `n8n-nodes-base.wait` · `{"typeVersion": 1.1}`
- **Configured input** Plan retry after provider cooldown [main 0 -> 0]
- **Configured output** Story Planner [main 0 -> 0]
- **Expected input** Current item stream plus configured duration
- **Expected output** Saved item stream resumes on the main port.
- **Credential reference types** None declared on this node.
- **Expression references** No literal cross-node selector found.
- **Actual input source** No retained source metadata.
- **Actual output** No execution payload retained.
- **Finding** Configuration and graph inspected. No additional node-specific failure established in retained evidence.
- **Cause and modification** Existing configuration retained.
- **Validation and status** Partially passed. Static inventory and available historical data. Current live path pending.

**Original parameters and prompt source**

```json
{
  "resume": "timeInterval",
  "amount": "={{ $json._plannerWait }}",
  "unit": "seconds"
}
```

## Website reader regression

Signed in to the authorized account and checked the History links over the real local website. The saved 7–11 story Luna's Lost Treasure had a video loaded at 1920 × 1080, 129.47 seconds, readiness 4 with no media error. The saved 5–7 story Asha and the Red Seed Tray showed a five-page comic, with the first image loaded at 1600 × 2200. These stories predate this audit deployment. The younger-age Nora draft was saved at the account limit, so neither new generation nor end-to-end recovery after this deployment has been verified.
Mehar account live rerun: Nora and the Park Cleanup (ages 5–7), execution 1331, completed and persisted five comic pages, five scene images, two intros, one 1080p video and five activities. Browser loaded the video and comic and opened activities. All 3530 frames decoded, 30 sampled. Key action crops show the wrapper and bin. Scene 3 contains a duplicate squirrel and the reader labels some illustrations as needing visual review. A transfer question does not establish whether a plastic cup is recyclable. A fresh 7–11 generation test remains separate.

## Nora follow-up and acceptance criteria

| Phase | Evidence from the delivered story | Follow-up |
| --- | --- | --- |
| Introduction | Character cards and decision prompt render. Nora and Sam are easy to tell apart. | Retained. |
| Scene 1 | Both characters and the playing setting are clear. | Retained. |
| Scene 2 | Red wrapper is visible in the primary crop near 36 seconds. Some subsequent face crops leave it out. | Comic captions that name a subject must keep it visible, with an observable action consistent with the still. |
| Scene 3 | Source art shows two squirrels even though the narration refers to one. The primary crop near 52 seconds shows the litter hazard. | Scene writer names the quantity of any central non-cast animal. Vision review is instructed to detect duplicated essential animals even outside the character bible. |
| Scene 4 | Red wrapper and green bin are clear in the primary disposal shot near 76 seconds. | Retained the object-centered crop and wide fallback. |
| Scene 5 | Cleanup conclusion is legible and both characters retain recognizable designs. Some crops omit the squirrel referred to by narration. | Same subject-in-frame caption instruction applies. |
| Activities | Two story decisions plus three everyday examples. Plastic cup recycling question leaves material and accepted disposal rules unspecified. Asking an adult can also be reasonable when an animal is near litter. | Require one defensible option under the stated facts. Never penalize seeking adult help in a situation with a safety concern. |
| Runtime | 3530 frames decoded, 30 visually sampled. All five comic pages, five scene illustrations, two intro pages and five questions reviewed. The reader marked the story preview. | Published update targets future generations. Saved Nora assets retain their historical test evidence. |

Verified the live and Desktop graphs matched after deployment. Checked unique names and valid endpoints across all 104 nodes and 116 edges. Published changes in Story Planner, Basic LLM Chain, Build Comic Planner Request and the native Check Pictures operation. The six workflow regression checks passed. The workflow intentionally retains limited successful execution data, so the graph review cannot establish live behavior for every node.

## Sana and the Paper Bridge — output review

- **Execution 1338** completed after 734 seconds. Planning, characters, script, images, comic, narration, and video checkpoints completed in PostgreSQL. Successful node payloads were pruned under the configured n8n retention policy.
- **Video and comic** show the story setup and final bridge. At about 48 and 88 seconds and in corresponding narrow comic panels, the focus can exclude the paper under discussion. Scene 3 shows the paper hanging between supports even though the narration describes laying it across them. The same classroom appears as a blank studio in early art and as a furnished room later.
- **Introductions** show multiple figures on single-character cards. The adventure page shows both characters but uses a generic outdoor setting.
- **Activities** include two story choices and three transfer questions. The transfer questions repeatedly ask the learner to keep everything else the same, and one proposes twisting a straw. The recap asserts that thicker material can hold more weight without identifying the shape or test conditions.
- **Changes** Story Planner now asks for scoped scientific claims and distinct transfer reasoning tasks. Basic LLM Chain specifies real support surfaces, orientation, and fixed trial geometry. Extract Characters for Reference Images and Build Scene Reference + Prompt put the single-pose and real setting instructions first. Build Adventure Image Request1 uses the story location. Prepare Phase 5 Input uses the validated plan and character bible. Build Comic Planner Request and Crop Comic Panels keep caption evidence in frame, with wide framing when a reliable crop is unavailable.
- **Deployment evidence** The published workflow matched the Desktop JSON export. Graph integrity and 52 Code node compilations passed. Backed-up publication preceded execution 1339.

## Tara and the Missing Marker — live generation and recovery

| Check | Result |
| --- | --- |
| Website input | Submitted on the live StorySpark site at http://127.0.0.1:8000 using the same signed-in account as Sana. The 5–7 lesson asked children to tell the truth after a mistake and help put it right. |
| Execution 1339 | 92 nodes recorded results. Planning, characters, script, images, comic and narration completed. Render Video and SS Build Uploads also succeeded. |
| Root cause | Renderer logs show a 3,626-second wall-clock gap between slices 2,400 and 2,550. The renderer resumed and finished all 3,970 frames, with HTTP 200 and no cgroup OOM kills. The backend's 45-minute stale-job sweep had already failed the job, and SS Upload File received a job-inactive rejection. The wall-clock gap is consistent with a host pause. |
| Recovery | Reopened only the original stale job after checking that it was the latest attempt and the queue was idle. Replayed 13 verified binaries from execution 1339 through the existing authenticated upload and completion callbacks. No planning, image generation or rendering was repeated. All seven checkpoints and the story status show completed. n8n retains execution 1339 as an error for the original upload rejection. |
| Video | 1920 × 1080 H.264 and AAC audio, 132.33 seconds. All 3,970 frames decoded and 34 visually sampled. The marker stays recognizable in the main table shots. A face crop near 64 seconds omits it. The concluding scene adds an extra figure, and Tara's clothing differs from the requested yellow sweater. |
| Comic and opening pages | All five comic pages, two openings and five scene images reviewed. The opening lineup uses one portrait per character and the classroom is consistent. Page 5 repeats the extra figure, and the pictured handoff is less specific than the narrated replacement. |
| Activities | All five saved questions reviewed. Two check telling the truth and helping repair the mistake. Three apply the idea to snack, art and library scenarios. The snack explanation promises a fresh slice and good health. That is too strong, and it mixes hygiene and honesty. The art and library questions more directly assess the intended objective. |
| Vision budget | The provider issued 63-second waits. A 90-second cap left four images unchecked and the corrected first scene later unchecked. All five warnings were kept in the job result. The live operation now prioritizes the conclusion and decision evidence, preserves cooldown usage across redraws and has a 210-second total wait budget. |
| Permanent changes | Basic LLM Chain1 receives the exact appearance briefing. The backend permits a five-minute reconnection window for videos already rendering after startup or a detected long sweeper gap. Other stages retain the normal stale policy. |
| Final verification | Live Veloura matches the Desktop export. The native visual operation matches the deployed file. Six workflow checks and 44 backend tests passed. Restarted the idle backend from the Desktop project. Website health returned 200, and the protected n8n webhook rejected an unauthenticated probe with 403. |
| Remaining verification | The browser became inaccessible after recovery. The new video track and frame data, images, questions and PostgreSQL status were verified directly. Post-recovery reader playback and a new run of the final visual-review changes are unverified. |

The final Story Planner prompt addresses the snack-question finding. It keeps scored choices on the taught objective and limits feedback to immediate, plausible consequences. Six workflow checks passed against the final export.

## Lina and the Paper Pinwheel — live regression

| Check | Observed result |
| --- | --- |
| Website | Generated from the same signed-in account through the real story wizard. The brief used ages 5–7 and the learning objective of recognizing moving air from a visible effect. |
| Execution 1341 | StorySpark marked the first attempt completed after 1,046 seconds, with no job error. Completed checkpoints in seconds from submission were planning 20, characters 32, script 83, images 329, comic 535, narration 666, video 1041. Video rendering returned HTTP 200 with all 3,874 frames. Completed node payloads were not retained by the active n8n configuration. |
| Video and comic | Reviewed 33 frames, all five scene images, all five comic pages and both openings. The 1080p H.264 video has AAC audio and is 129.13 seconds long. Lina's yellow jacket, Omar's green sweater, the two-character cast and the blue pinwheel persisted. Scene 3 changes the bench details, and some scenes do not show a clear motion cue. A narrow shot at about 32 seconds omits Omar while the narrator names him. |
| Activities and facts | Reviewed all five questions. One asks how to tell if the air is already moving but marks blowing on the pinwheel as correct. Recap wording implies that the pinwheel's speed directly measures wind and that no spin proves still air. Transfer questions also reuse nearly the same reasoning. |
| Visual review | Scenes 2 and 3 exhausted the vision quota and review budget. The conclusion and the other scenes passed without an unchecked-scene warning. One practice activity had confirmed illustration evidence. |
| Corrections | Updated the planner and scene writer to distinguish observing from intervening, teach limits of a visual indicator, and show motion cues while keeping the trial setup consistent. Expanded the existing Validation2 fact-check to review proposed facts, decision choices and transfer questions. Validated corrections flow to the video, quizzes and saved result. Build Video Payload uses the original wide scene when a narrator names a character absent from the selected crop. |
| Regression and publication | Verified backup before changes. The live workflow and three updated custom operations matched the Desktop files after publication. Six workflow checks, 44 backend tests and targeted lesson and framing fixtures passed. Protected webhook and website health verified. |
| Verification limits | Browser control stopped responding after the new run. Reviewed saved media, lesson data and workflow checkpoints directly. The browser had successfully played Tara's previously recovered video before the interruption. A new live run using Lina's follow-up corrections has not been performed. |

## Dev and the Blue Toy Car — final live regression

| Check | Observed result |
| --- | --- |
| Real generation | Submitted via the running website's authenticated StorySpark API because the browser tool timed out. The same account was verified by access to Lina's existing story. The test used ages 5–7, a single blue toy car and a fair comparison of two ramp heights. |
| Execution 1342 | First attempt completed in 1,170 seconds without a job or upload error. Seven checkpoints completed. Relative to the first planning event, planning finished at 14 s, characters at 26 s, script at 87 s, images at 316 s, comic at 530 s, narration at 604 s, video at 1,150 s. The renderer returned HTTP 200 and no cgroup OOM kill was recorded. |
| Media delivery | All 13 media assets served through the authenticated experience endpoint. The video returned 206 to a byte-range request and the comic PDF returned a valid PDF header. An initial test script used /assets rather than the documented /media endpoint. The correct endpoint passed. Browser playback remained unverified. |
| Video and comic review | All 3,756 frames decoded and 32 were visually sampled. The 125.20-second 1080p H.264 video has an AAC track. Reviewed five scene images, all five comic pages and both openings. The two characters and outfit colors stayed consistent. The blue car was recognizable but its body shape shifted. The ramp changed from straight to curved, and some scenes show the car beside the ramp or a character on it during narration about the trial. |
| Activities | Reviewed all five questions. The learning goal and no-push condition were retained. One transfer item wrongly applies a ramp explanation to floating paper boats. Three applications repeat nearly the same design decision or assert a result without measurement. |
| Visual review | Four warnings were recorded. Three scenes exceeded the quota and time budget. The fourth lacked a valid cast count. The lesson remains a preview. |
| Fixes | Updated Story Planner and Basic LLM Chain to specify fixed equipment geometry, a clear track, the correct object position and plausible transfer situations. Validation2 can replace individual flawed transfer questions and distinguish a fair procedure from its possible outcome. SS Finish now reports unavailable or incomplete curriculum review. CheckPictures batches up to two scene images into one request and keeps scene-level verdicts, targeted redraws and bounded cooldowns. |
| Final verification | Published the workflow after backup and verified the Desktop graph and both updated native operations. Six workflow checks, 44 backend tests and targeted fixtures passed. A native Docker test composed two actual Dev scene images into one vision request, using a fixture for the provider response. Website health and the protected workflow webhook responded. The final fixes have not been tested by a further provider-backed full story. Dev's saved assets predate the follow-up. |

## Ira and the Wobbly Tower — paired review live test

Ira and the Wobbly Tower was submitted from the signed-in website at http://127.0.0.1:8000. Execution 1343 completed on the first attempt in 1,139 seconds with all seven stage checkpoints complete and no generation or upload error. The execution snapshot contained the revised planner, and the active visual-review and educational-review operations matched the Desktop files by SHA-256. No visual or curriculum warnings were saved. Both practice activities carried a verified scene link. Individual provider request bodies were not retained, so the exact batching and retry count could not be independently counted for this run.

Reviewed the complete set of five scene images, five comic pages, two opening pages, and five activities. All 3,862 frames decoded at 30 fps and 33 frames were visually sampled. The 1920 × 1080 video was 128.73 seconds with an AAC track. The real browser downloaded both the PDF and the video and displayed the first activity with answer feedback under the QA nickname. The downloaded video matched the stored file byte for byte. The reader initially showed a playback warning. The direct authenticated stream played, and reopening the reader subsequently played past five seconds with no media error.

The cast, shirt colors and classroom location stayed recognizable. The experiment illustrations did not pass manual review. In scene 2, the narration says three brown blocks were placed on the base, while the picture shows two. Scene 3 omits the red base. Scene 4 shows loose blocks while the video says the wider tower stays upright. The ending uses a different stack. Around 44–48 seconds the narration says the tower grows taller but its height remains unchanged. The submitted brief also introduces a possible height change by rotating the same rectangular base block while asking to keep tower height fixed. Transfer questions repeat the same choice and sometimes promise that a tower will remain upright or tip. The sandcastle-on-rock example leaves the relevant support geometry unclear.

The run confirms the previous release is active and no scenes were marked unreviewed. The discrepancies show that a completed provider check is insufficient evidence of cross-scene experiment continuity. Saved media remains available as a QA example.

## Explicit scene evidence and Aya regression

The previous review could clear a scene from character counts and an empty general issue string. The published revision passes two observable scene requirements from the scene writer into image generation, review, and the comic planner. The paired reviewer compares prop appearance and state and supplies a verdict for each requirement. A confirmed mismatch requests a targeted redraw. Missing or unclear evidence clears neither the scene nor its linked activity illustration. The planner also resolves controls that would otherwise change together.

Verified the active workflow graph and both updated native operations against the Desktop project by hash. Replayed actual Ira scenes 3 and 4 through the deployed Docker operation. Both were routed to a targeted redraw using manually determined verdicts for the absent red base and missing upright tower. This checked the image inputs, prompt, and workflow behavior using controlled responses. It did not establish what the provider would independently detect.

StorySpark was offline at the start of the resumed session. Restarted the existing backend and verified health. The signed-in story wizard saved Aya and the Two Tower Bases as a draft. The rolling account limit of 10 jobs prevented dispatch, so no fresh Aya images, video or activities were generated. The next slot was expected around 19:56 PKT on December 3 assuming no other request takes it.


## Live tower stability regression

Story **Pip and the Two Tower Bases**, ages 5–7, was submitted through the signed-in StorySpark website. The brief used two equal-height bases, a narrow red one and a wide blue one, with the same two yellow blocks moved between trials. One story record was used throughout these tests.

| n8n execution | Observed outcome | Root cause and correction |
| --- | --- | --- |
| 1344 | Failed at visual review after 5 min 42 sec. Four scene images had unresolved differences. | The reviewer caught missing or misplaced cubes and an obstructed blue base. Its rejected-image descriptions were being copied into the next generation prompt, while generic prop matching could include the wrong base and omit the cubes’ design. Scene prompts now start with visible requirements and redraws use the original scene evidence, with props and their support surface unobstructed. The planner keeps previously moved props out of the final image. |
| 1346 | Failed at planner recovery after the planner omitted the second required decision question. | The n8n error output shortened the validation diagnostic. The recovery step now recognizes the observed shortened message and keeps the existing bounded retries. The planner step instructions explicitly require the second question. |
| 1348 | Failed during scene JSON validation after planning and characters had completed. | The model moved a closing brace from after the choices array to before it. The parser now handles that narrow transposition and a duplicated final-choice brace. It then runs the normal validation. The exact recorded provider response passed local replay with five scenes, two decisions, and two visual checks per scene. |
| 1350 | Passed story and character validation, then blocked scene 4 after two redraws. Manual inspection also found that the reviewer cleared adjacent yellow cubes in scene 3 instead of a vertical stack and cleared the wrong tower shapes in scene 5. | The rejected scene required a fallen tower and equal standing height in the same frame. The story fact-checker received the action and narration but omitted the visual evidence list from its request. It now receives the list and is instructed to check that the expected picture shows a single physically possible moment with consistent object counts. |
| 1352 | Passed planning, character generation, and script validation. Cloudflare returned HTTP 429 at `Generate Final Scene (2 refs)` on the second redraw after 4 min 02 sec. | The single-scene fall and equal-height conflict was absent in the new checked script, but the reviewer accepted a visual comparison showing two towers despite the brief reusing the same cubes. The execution exposes HTTP 429 without the Cloudflare error code or a retry interval. The failed attempt persisted no media and did not reach the comic, video, or activity delivery stages. |

Verified published workflow and Desktop export against the staged workflow. Verified the live and Desktop scene operation by SHA-256. Regression checks cover positive redraw instructions, the shortened planner diagnostic, both narrowly repairable brace cases, and rejection of unrelated malformed JSON.

On December 3, 2026, the signed-in website test had five executions and zero successful final generations. The current tower brief remains a failed visual regression test. Successful stage checks and controlled repair tests are separate from final media verification. Review screenshots are available in the task workspace for executions 1344 and 1350. Cloudflare maps both daily allowance exhaustion and temporary capacity to HTTP 429. [Workers AI error reference](https://developers.cloudflare.com/workers-ai/platform/errors/)


## Cloudflare scene image recovery and Milo website test

The existing one- and two-reference Cloudflare route returned HTTP 429 with code 4006 and a daily-allocation message. A direct replay of the 572-character request using the already configured three-reference Cloudflare connection returned HTTP 200 and an image. The replay kept the model, image dimensions and reference image.

The three existing scene-generation nodes retain their account assignments and use `Veloura Scene Images`. Verified quota responses stop requests to the affected connection within the current image batch. Temporary HTTP failures allow one bounded retry. `Recover Scene Images` uses the existing alternate connection for pending items only, retaining each successful provider response and the original references for failed items. It passes the same image response structure to the existing converter. It does not send a second request to an alternate connection that already rejected the item. The native node and operation reside in `n8n/custom`; deploy the two files with the workflow when restoring onto a fresh n8n instance.

The live workflow was backed up, published and compared to the Desktop export. The six existing workflow checks and the new Cloudflare scene recovery check passed. The new test verifies preservation of successful images during a mixed result, request count, deferred retry, alternate routing and permanent failure handling.

On December 3, 2026, the signed-in website submitted **Milo and the Yellow Book Cart**, ages 5–7. Veloura execution 1358 logged three image recovery rounds. The app marked the job completed in 980 seconds and persisted five scene images, five comic pages, two introductory pages, the video, and five activities. At final inspection the n8n execution row still displayed `running`; application completion, the actual media and the website were verified independently.

The video played in the website. All 3,215 frames decoded; 28 sampled frames, all five scene images and all five comic pages were inspected. The saved H.264/AAC video is 1920×1080 and approximately 107.17 seconds. The browser turned to the next comic page and exposed the PDF download control. The five activities completed through the website, and the database saved four independent outcomes and one with practice for the QA reader.

The return scene shows the green book clearly on the yellow cart. The closing image shows additional similar green books. The first story question was served without scene evidence, and automated review timed out on scene 3. The website marks the output as a preview pending visual review. The audio stream was verified with ffprobe; the complete narration was not listened to in real time.
