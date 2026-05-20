/** Default template bodies — use {{UPPER_SNAKE}} for editable placeholders; {{FIRM_IDENTITY_BLOCK}} for fixed firm text. */

export const ITR_ENGAGEMENT_TEMPLATE_BODY = `
INCOME TAX RETURN FILING — ENGAGEMENT LETTER

Date: {{ENGAGEMENT_DATE}}

To,
{{CLIENT_NAME}}
{{CLIENT_ADDRESS}}
PAN: {{CLIENT_PAN}}
Email: {{CLIENT_EMAIL}}
Phone: {{CLIENT_PHONE}}

Subject: Engagement for preparation and filing of Income Tax Return — Assessment Year {{ASSESSMENT_YEAR}} (Financial Year {{FINANCIAL_YEAR}})

Dear {{CLIENT_SALUTATION}},

1. PARTIES AND FIRM DETAILS

{{FIRM_IDENTITY_BLOCK}}

The Client ("you", "your") is {{CLIENT_NAME}}, categorized as {{CLIENT_CATEGORY}}, with PAN {{CLIENT_PAN}}.

2. SCOPE OF ENGAGEMENT

2.1 The Firm is engaged to provide professional services for the preparation, review, and electronic filing of your Income Tax Return for Assessment Year {{ASSESSMENT_YEAR}} (Financial Year {{FINANCIAL_YEAR}}) in respect of {{ITR_TYPE}} under the {{TAX_REGIME}}.

2.2 Scope includes: {{ENGAGEMENT_SCOPE}}

2.3 Any representation, litigation, refund advisory, or special audit work requires separate written agreement.

3. CLIENT RESPONSIBILITIES

3.1 You shall provide complete, accurate, and timely information and supporting documents.

3.2 You remain responsible for the correctness of income, deductions, and disclosures.

3.3 You shall review drafts and confirmations before authorizing filing.

4. FEES AND EXPENSES

4.1 Professional fees: {{PROFESSIONAL_FEES}}

4.2 GST applicability on fees: {{GST_APPLICABILITY}}

4.3 Billing terms: {{BILLING_TERMS}}

4.4 Payment terms: {{PAYMENT_TERMS}}

5. AUTHORITY AND GOVERNING LAW

5.1 {{AUTHORITY_AND_LEGAL}}

5.2 This engagement is governed by the laws of India. Courts at {{JURISDICTION_CITY}} shall have exclusive jurisdiction.

5.3 Digital acceptance via OTP verification and recorded declarations constitutes valid acceptance.

6. CONFIDENTIALITY

We maintain confidentiality per applicable professional standards and law, except where disclosure is required.

7. LIMITATION OF LIABILITY

Liability is limited as permitted by law. We do not guarantee any particular outcome, refund, or absence of departmental scrutiny.

8. ACCEPTANCE

By accepting through {{MODE_OF_ACCEPTANCE}} at {{PLACE}}, you confirm that you have read, understood, and agree to this Letter.

CLIENT ACCEPTANCE (recorded electronically)

Client: {{CLIENT_NAME}}
Assessment Year: {{ASSESSMENT_YEAR}}
Acceptance date: {{ACCEPTANCE_DATE}}

---
Template version {{TEMPLATE_VERSION}} | Document generated for client consent review.
`.trim();

export const GST_ENGAGEMENT_TEMPLATE_BODY = `
GST COMPLIANCE & RETURN FILING — ENGAGEMENT LETTER

Date: {{ENGAGEMENT_DATE}}

To,
{{CONTACT_PERSON_NAME}}
{{BUSINESS_NAME}}
{{CLIENT_ADDRESS}}

Subject: Engagement for GST compliance and return filing — Financial Year ending 31 March {{FY_END_YEAR}}

Dear Sir/Madam,

1. PARTIES AND FIRM DETAILS

{{FIRM_IDENTITY_BLOCK}}

The Client ("you", "your", "us") is {{BUSINESS_NAME}} ({{CONSTITUTION_OF_BUSINESS}}), represented by {{CONTACT_PERSON_NAME}}. Primary contact: {{CLIENT_NAME}}.

2. SCOPE OF ENGAGEMENT

Engagement period: From {{ENGAGEMENT_START_MONTH}} {{ENGAGEMENT_START_YEAR}} to financial year ending 31 March {{FY_END_YEAR}}.

2.1 Scope of services:

{{SCOPE_OF_ENGAGEMENT}}

2.2 Scope exclusions:

{{SCOPE_EXCLUSIONS}}

2.3 Any representation, litigation, registration, or special audit work requires separate written agreement.

3. CLIENT RESPONSIBILITIES

3.1 You shall provide complete, accurate, and timely information, books, invoices, and reconciliations.
3.2 You remain responsible for correctness of outward supplies, input tax credit claims, tax liability, and statutory disclosures.
3.3 You shall review drafts and confirmations before authorizing filing.
3.4 The Client confirms that all records, invoices, reconciliations, credentials, and information shared with the Firm are true, complete, and legally compliant.
     The Firm shall rely entirely on management-provided information and shall not independently verify authenticity unless separately agreed in writing.
3.5 The Client authorizes the Firm to use designated email IDs, mobile numbers, and communication channels for operational convenience solely for compliance execution purposes.Ownership and legal responsibility of statutory filings shall continue to remain with the Client.
3.6 Either party may terminate the engagement through written communication. The Client shall remain liable for fees and compliances relating to work performed up to termination date.
4. FEES AND EXPENSES

{{FEES_AND_EXPENSES}}

5. AUTHORITY AND GOVERNING LAW

5.1 You authorize the Firm to prepare and file returns based on your confirmations through the secure consent portal.
5.2 This engagement is governed by the laws of India. Courts at {{JURISDICTION_CITY}} shall have exclusive jurisdiction.
5.3 Digital acceptance via OTP verification and recorded declarations constitutes valid acceptance.

6. CONFIDENTIALITY

We maintain confidentiality per applicable professional standards and law, except where disclosure is required.

7. LIMITATION OF LIABILITY

Liability is limited as permitted by law. We do not guarantee any particular outcome, refund, or absence of departmental scrutiny.

8. ACCEPTANCE

By accepting through {{MODE_OF_ACCEPTANCE}} at {{PLACE}}, you confirm that you have read, understood, and agree to this Letter.

CLIENT ACCEPTANCE (recorded electronically)

Business: {{BUSINESS_NAME}}
Contact: {{CONTACT_PERSON_NAME}}
Engagement period: {{ENGAGEMENT_START_MONTH}} {{ENGAGEMENT_START_YEAR}} to FY ending 31 March {{FY_END_YEAR}}
Acceptance date: {{ACCEPTANCE_DATE}}

---
Template version {{TEMPLATE_VERSION}} | GST engagement letter for client consent review.
`.trim();
