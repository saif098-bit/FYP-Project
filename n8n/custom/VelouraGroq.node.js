const operations = {
  Validation2: require('./operations/Validation2'),
  LocateCharactersGroqVision1: require('./operations/LocateCharactersGroqVision1'),
  LocateSpeakersGroqVision1: require('./operations/LocateSpeakersGroqVision1'),
  AddOpeningPages: require('./operations/AddOpeningPages'),
  StoryQACheck: require('./operations/StoryQACheck'),
  CheckPictures: require('./operations/CheckPictures'),
};
class VelouraGroq {
  description = {
    displayName: 'Veloura Groq', name: 'velouraGroq', group: ['transform'], version: 1,
    description: 'Run a bundled Veloura operation using a saved provider credential',
    defaults: {name: 'Veloura Groq'}, inputs: ['main'], outputs: ['main'],
    credentials: [{name:'httpHeaderAuth',required:true}],
    properties: [{displayName:'Operation',name:'operation',type:'options',
      options: [{"name": "Validation2", "value": "Validation2"}, {"name": "Locate Characters (Groq Vision)1", "value": "LocateCharactersGroqVision1"}, {"name": "Locate Speakers (Groq Vision)1", "value": "LocateSpeakersGroqVision1"}, {"name": "Add Opening Pages", "value": "AddOpeningPages"}, {"name": "Story QA Check", "value": "StoryQACheck"}, {"name": "Check Pictures", "value": "CheckPictures"}], default:'Validation2'}, {displayName:'Visual Review Provider',name:'visionProvider',type:'options',
      displayOptions:{show:{operation:['CheckPictures']}},options:[{name:'Groq',value:'groq'},{name:'NVIDIA',value:'nvidia'}],default:'groq'}]
  };
  async execute() {
    const op = this.getNodeParameter('operation', 0);
    if (!Object.hasOwn(operations, op)) throw new Error('Unknown Veloura operation');
    const proxy = this.getWorkflowDataProxy(0);
    const nvidiaReview = op === 'CheckPictures' && this.getNodeParameter('visionProvider', 0, 'groq') === 'nvidia';
    const sendRequest = options => {
      if (nvidiaReview && options.url === 'https://api.groq.com/openai/v1/chat/completions' && options.method === 'POST') {
        const {max_completion_tokens, ...body} = options.body;
        return this.helpers.httpRequestWithAuthentication.call(this, 'httpHeaderAuth', {
          ...options, disableFollowRedirect:true, url:'https://integrate.api.nvidia.com/v1/chat/completions',
          body:{...body, model:'nvidia/nemotron-3.5-super-vl-120b-a12b',
            max_tokens:max_completion_tokens, stream:false, chat_template_kwargs:{enable_thinking:false}},
        });
      }
      if (options.url === 'https://api.groq.com/openai/v1/chat/completions' && options.method === 'POST')
        return this.helpers.httpRequestWithAuthentication.call(this, 'httpHeaderAuth', {...options,disableFollowRedirect:true});
      return this.helpers.httpRequest(options);
    };
    const result = await operations[op].call(this, proxy.$, proxy.$input, proxy.$runIndex, sendRequest);
    return [result];
  }
}
module.exports = {VelouraGroq};
