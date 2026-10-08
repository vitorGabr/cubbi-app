import type {
  CreateLoanInput,
  Loan,
  LoanList,
  LoanPerson,
} from '@/features/loans/types/loan.types';
import { apiClient } from '@/shared/services/api-client';

export async function getLoans(): Promise<LoanList> {
  const response = await apiClient.get<LoanList>('/loans');
  return response.data;
}

export async function getLoanContacts(): Promise<LoanPerson[]> {
  const response = await apiClient.get<LoanPerson[]>('/loans/contacts');
  return response.data;
}

export async function getActiveLoan(nodeId: string): Promise<Loan | null> {
  const response = await apiClient.get<Loan | null>(`/nodes/${nodeId}/loans/active`);
  return response.data;
}

export async function createLoan(nodeId: string, input: CreateLoanInput): Promise<Loan> {
  const response = await apiClient.post<Loan>(`/nodes/${nodeId}/loans`, input);
  return response.data;
}

export async function returnLoan(loanId: string): Promise<Loan> {
  const response = await apiClient.post<Loan>(`/loans/${loanId}/return`);
  return response.data;
}

export async function deleteLoan(loanId: string): Promise<void> {
  await apiClient.delete(`/loans/${loanId}`);
}
