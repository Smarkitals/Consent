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

2.3 Services are limited to matters agreed in this Letter. Any additional advisory, representation, or compliance work will require a separate written agreement and fee quote.

3. CLIENT RESPONSIBILITIES

3.1 You shall provide complete, accurate, and timely information, documents, and confirmations required for the return.

3.2 You remain solely responsible for the truthfulness of data furnished, maintenance of supporting records, and consequences of omissions or misstatements.

3.3 You shall review draft computations and the return before authorizing filing.

4. FEES AND BILLING

4.1 Professional fees for this engagement: {{PROFESSIONAL_FEES}}

4.2 Billing terms: {{BILLING_TERMS}}

4.3 Out-of-pocket expenses, if any, shall be charged at actuals with prior intimation where practicable.

5. AUTHORITY AND LEGAL

5.1 {{AUTHORITY_AND_LEGAL}}

5.2 This engagement is governed by the laws of India. Courts at {{JURISDICTION_CITY}} shall have exclusive jurisdiction, subject to applicable law.

5.3 Digital acceptance via the Firm's secure consent portal constitutes valid acceptance when completed with OTP verification and recorded declarations.

6. CONFIDENTIALITY AND DATA

We shall maintain confidentiality of your information in accordance with applicable professional standards and law, except where disclosure is required by law or regulator.

7. LIMITATION OF LIABILITY

Our liability is limited to the extent permitted by law and professional regulations. We do not insure or guarantee any particular tax outcome, refund amount, or absence of scrutiny.

8. ACCEPTANCE

By accepting this Letter through {{MODE_OF_ACCEPTANCE}} at {{PLACE}} on the consent portal, you confirm that you have read, understood, and agree to the terms herein.

For {{FIRM_NAME}}

_________________________
Authorized Signatory
Name: {{AUTHORIZED_SIGNATORY_NAME}}
Designation: {{AUTHORIZED_SIGNATORY_DESIGNATION}}

CLIENT ACCEPTANCE (recorded electronically via secure consent portal)

Client: {{CLIENT_NAME}}
Assessment Year: {{ASSESSMENT_YEAR}}
ITR Type: {{ITR_TYPE}}
Place: {{PLACE}}
Mode: {{MODE_OF_ACCEPTANCE}}

---
Template version {{TEMPLATE_VERSION}} | Document generated for client consent review.
`.trim();

export const GST_ENGAGEMENT_TEMPLATE_BODY = `
GST COMPLIANCE & RETURN FILING — ENGAGEMENT LETTER

Date: {{ENGAGEMENT_DATE}}

To,
{{CLIENT_NAME}}
{{CLIENT_ADDRESS}}

Subject: Engagement for GST compliance and return filing — Financial Year ending 31 March {{FY_END_YEAR}}

Dear Sir/Madam,

1. PARTIES AND FIRM DETAILS

{{FIRM_IDENTITY_BLOCK}}

The Client ("you", "your", "us") is {{CLIENT_NAME}}.

2. SCOPE OF ENGAGEMENT

2.1 The Firm is engaged to provide professional services for GST compliance, preparation, and filing of applicable GST returns for the financial year ending 31 March {{FY_END_YEAR}}, commencing from {{ENGAGEMENT_START_DATE}}.

2.2 Services include compilation and filing based on books, records, invoices, and information provided by you, subject to the scope agreed in this Letter.

2.3 Any representation, litigation, refund advisory, or special audit work requires separate written agreement.

3. CLIENT RESPONSIBILITIES

3.1 You shall provide complete, accurate, and timely information, books, invoices, and reconciliations.

3.2 You remain responsible for correctness of outward supplies, input tax credit claims, tax liability, and statutory disclosures.

3.3 You shall review drafts and confirmations before authorizing filing.

4. FEES AND EXPENSES

4.1 Professional fees: {{PROFESSIONAL_FEES}}

4.2 GST applicability on fees: {{GST_APPLICABILITY}}

4.3 Out-of-pocket expenses: {{OUT_OF_POCKET_EXPENSES}}

4.4 Payment terms: {{PAYMENT_TERMS}}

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

For {{FIRM_NAME}}

_________________________
Authorized Signatory
Name: {{AUTHORIZED_SIGNATORY_NAME}}
Designation: {{AUTHORIZED_SIGNATORY_DESIGNATION}}

CLIENT ACCEPTANCE (recorded electronically)

Client: {{CLIENT_NAME}}
Engagement start: {{ENGAGEMENT_START_DATE}}
FY ending: 31 March {{FY_END_YEAR}}
Acceptance date: {{ACCEPTANCE_DATE}}

---
Template version {{TEMPLATE_VERSION}} | GST engagement letter for client consent review.
`.trim();
