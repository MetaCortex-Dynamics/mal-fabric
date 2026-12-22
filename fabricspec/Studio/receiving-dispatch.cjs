'use strict'

function receivingDispatch(fallback, opening, postings) {
  return async request => {
    if (request?.v === 2) {
      const aliases = {
        interruptedReceiving: 'job', receivingChain: 'chain',
        receivingAct: 'act', receivingVerify: 'verify', receivingTrace: 'trace'
      }
      if (Object.hasOwn(aliases, request.op)) {
        const op = aliases[request.op]
        if (op === 'job' || op === 'chain') {
          if (Object.keys(request).some(key=>!['v','op','options'].includes(key)) ||
              (request.options !== undefined &&
               (!request.options || typeof request.options !== 'object' ||
                Array.isArray(request.options) ||
                Object.keys(request.options).some(key=>['v','op'].includes(key))))) {
            return {v:2,standing:'PROPOSE',verdict:'NO',issue:'receiving options'}
          }
          request = {v:2, ...request.options, op}
        } else {
          request = {...request, op}
        }
      }
    }
    const format = request?.checkpoint?.format
    if (request?.op === 'job' || format === 'fabric-opening/1') {
      return opening(request)
    }
    if (request?.op === 'chain' || format === 'fabric-postings/1') {
      return postings(request)
    }
    const result = await fallback(request)
    if (request?.op === 'describe' && result.verdict === 'IF_THEN') {
      Object.assign(result.operations, {
        interruptedReceiving: [], receivingChain: [],
        receivingAct: ['checkpoint','action'], receivingVerify: ['checkpoint'],
        receivingTrace: ['checkpoint','id']
      })
      Object.assign(result.optional, {
        interruptedReceiving: ['options'], receivingChain: ['options']
      })
    }
    return result
  }
}
if (typeof module !== 'undefined') module.exports = receivingDispatch
