import { computeVerhoeffCheckDigit } from './validators';

function validAadhaar(base11: string): string {
  const check = computeVerhoeffCheckDigit(base11);
  const full = `${base11}${check}`;
  return `${full.slice(0, 4)} ${full.slice(4, 8)} ${full.slice(8, 12)}`;
}

const AADHAAR_1 = validAadhaar('49281736251');
const AADHAAR_2 = validAadhaar('73829104562');

export interface SampleDataset {
  id: string;
  label: string;
  fileName: string;
  isCsv: boolean;
  content: string;
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'kyc-incident',
    label: 'KYC Incident Report (TXT)',
    fileName: 'kyc_escalation_log.txt',
    isCsv: false,
    content: `ESCALATION TICKET #INC-8492 — Payment Verification Failure
Reported By: Aarav Sharma (aarav.sharma@finvault.in)
Secondary Contact: +91 98765 43210 | Backup: 09876543210

Customer Identity Verification:
- Primary Email: aarav.sharma@finvault.in
- PAN Record: ABCPD1234F
- Aadhaar Number: ${AADHAAR_1}
- Corporate Card Charged: 4532-0151-1283-0366

Network Telemetry:
- Client IPv4 Endpoint: 192.168.14.228
- Edge Gateway IPv6: 2001:0db8:85a3:0000:0000:8a2e:0370:7334

Reviewer Note:
Escalated to Priya Nair (priya.nair@finvault.in, +91-9123456789).
Confirmed card 4532-0151-1283-0366 belongs to account linked with PAN ABCPD1234F.`,
  },
  {
    id: 'onboarding-csv',
    label: 'Customer Onboarding Batch (CSV)',
    fileName: 'onboarding_batch_q4.csv',
    isCsv: true,
    content: `customer_name,email,phone,pan,aadhaar,card_number,source_ip,notes
"Sharma, Aarav",aarav.sharma@finvault.in,+91 98765 43210,ABCPD1234F,${AADHAAR_1},4532 0151 1283 0366,103.24.58.19,"Verified via primary email aarav.sharma@finvault.in"
"Iyer, Meera",meera.iyer@cloudpay.co.in,9820112233,BTPPM4821K,${AADHAAR_2},5425 2334 3010 9903,2001:db8::ff00:42:8329,"Secondary device login from 103.24.58.19"`,
  },
];
