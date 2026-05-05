import { StateGraph, END, START, MemorySaver } from '@langchain/langgraph';
import { InvoiceStateAnnotation } from './lib/state';
import { parseNode } from './nodes/parse';
import { classifyNode } from './nodes/classify';
import { extractNode } from './nodes/extract';
import { validateMathNode } from './nodes/invoice-validate-math';
import { anomalyNode } from './nodes/anomalyNode';
import { checkInDBNode } from './nodes/ckeckInDB';
import enrichmentNode from './nodes/enrichment';
import autoApproveNode from './nodes/autoApprove';
import humanCheckpointNode from './nodes/humanCheckpoint';
import finalizeNode from './nodes/finalize';

export { InvoiceStateAnnotation } from './lib/state';
export type { InvoiceState } from './lib/state';

const graph = new StateGraph(InvoiceStateAnnotation) 
  .addNode('parse', parseNode)
  .addNode('classify', classifyNode)
  .addNode('extract', extractNode)
  .addNode('validateMath', validateMathNode)
  .addNode('checkInDB', checkInDBNode)
  .addNode('anomaly', anomalyNode)
  .addNode('enrichment', enrichmentNode) 
  .addNode('autoApprove', autoApproveNode)
  .addNode('humanCheckpoint', humanCheckpointNode)
  .addNode('finalize', finalizeNode)
  .addEdge(START, 'parse')
  .addEdge('parse', 'classify')
  .addEdge('classify', 'extract')
  .addEdge('extract', 'validateMath')
  .addEdge('validateMath', 'checkInDB')
  .addEdge('checkInDB', 'anomaly')
  .addConditionalEdges(
    'anomaly',
    (state) => state.status,
    {
      NEEDS_ENRICHMENT: 'enrichment',
      READY_TO_FINALIZE: 'autoApprove',
      REJECTED_INVALID_MATH: END,
    }
  ) 
  .addConditionalEdges(
    'enrichment',
    (state) => {
      const profile = state.vendorRiskProfile;
      if (!profile || profile.trustScore < 70 || profile.redFlags.length > 0) {
        return 'NEEDS_HUMAN_REVIEW';
      }
      return 'AUTO_APPROVED';
    },
    {
      AUTO_APPROVED: 'autoApprove',
      NEEDS_HUMAN_REVIEW: 'humanCheckpoint',
    }
  )
  .addEdge('autoApprove', 'finalize')
  .addEdge('humanCheckpoint', 'finalize')
  .addEdge('finalize', END);
 

const checkpointer = new MemorySaver();
export const invoiceGraph = graph.compile({ checkpointer });