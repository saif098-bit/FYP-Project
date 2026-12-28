const { runSceneImages } = require('./operations/runSceneImages');

class VelouraSceneImages {
  description = {
    displayName: 'Veloura Scene Images',
    name: 'velouraSceneImages',
    group: ['transform'],
    version: 1,
    description: 'Draw scene images using an existing Cloudflare Workers AI credential',
    defaults: { name: 'Veloura Scene Images' },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [{ name: 'httpHeaderAuth', required: true }],
    properties: [
      { displayName: 'Image Endpoint', name: 'endpoint', type: 'string', default: '', required: true },
      { displayName: 'Character Portraits', name: 'portraits', type: 'boolean', default: false },
      { displayName: 'Recover Failed Images', name: 'recovery', type: 'boolean', default: false },
      { displayName: 'Request Spacing (ms)', name: 'spacing', type: 'number', default: 2000 },
    ],
  };

  async execute() {
    const recovery = this.getNodeParameter('recovery', 0);
    const items = this.getInputData();
    if (recovery && items.every(item => !item.json._imageFailure)) return [items];
    const credential = await this.getCredentials('httpHeaderAuth');
    if (credential.name?.toLowerCase() !== 'authorization' || !/^Bearer\s+\S+$/.test(credential.value)) {
      throw new Error('Cloudflare image node requires a saved Authorization Bearer credential.');
    }
    const output = await runSceneImages({
      items,
      portraits: this.getNodeParameter('portraits', 0, false),
      recovery,
      endpoint: this.getNodeParameter('endpoint', 0),
      spacing: this.getNodeParameter('spacing', 0),
      authorization: credential.value,
      getReference: (index, key) => this.helpers.getBinaryDataBuffer(index, key),
      saveResponse: (image, id) => this.helpers.prepareBinaryData(
        Buffer.from(JSON.stringify({ result: { image } })), `${id}.json`, 'application/json'),
    });
    if (recovery) {
      const recovered = output.filter(item => item.json._imageRecovered).length;
      this.logger.info('Veloura recovered scene images', { executionId: this.getExecutionId(), recovered });
    }
    return [output];
  }
}

module.exports = { VelouraSceneImages };
