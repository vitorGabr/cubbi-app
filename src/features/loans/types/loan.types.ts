export type LoanStatus = 'out' | 'overdue' | 'returned';

export type LoanPerson = {
  userId: string | null;
  name: string;
  image: string | null;
};

export type Loan = {
  id: string;
  node: {
    id: string;
    title: string;
    metadata: { icon?: string } & Record<string, unknown>;
    path: { id: string; title: string }[];
  };
  borrower: LoanPerson;
  lentBy: { userId: string; name: string; image: string | null };
  dueOn: string | null;
  returnedAt: string | null;
  status: LoanStatus;
  createdAt: string;
};

export type LoanList = {
  lent: Loan[];
  borrowed: Loan[];
};

export type CreateLoanInput = {
  borrowerUserId?: string;
  borrowerName: string;
  dueOn?: string | null;
};
