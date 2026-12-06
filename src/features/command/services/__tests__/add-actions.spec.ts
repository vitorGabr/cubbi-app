import { describe, expect, it } from 'bun:test';

import { ADD_ACTIONS, planAddAction } from '@/features/command/services/add-actions';

describe('planAddAction', () => {
  it('abre o cadastro de item já na câmera ou na galeria', () => {
    expect(planAddAction('camera')).toEqual({
      kind: 'navigate',
      href: { pathname: '/nodes/create', params: { start: 'camera' } },
    });
    expect(planAddAction('gallery')).toEqual({
      kind: 'navigate',
      href: { pathname: '/nodes/create', params: { start: 'gallery' } },
    });
  });

  it('leva para a criação de ambiente', () => {
    expect(planAddAction('environment')).toEqual({
      kind: 'navigate',
      href: '/environments/new',
    });
  });

  it('pede um item antes de criar lembrete ou empréstimo', () => {
    expect(planAddAction('reminder')).toEqual({ kind: 'pick-item', purpose: 'reminder' });
    expect(planAddAction('loan')).toEqual({ kind: 'pick-item', purpose: 'loan' });
  });

  it('tem um plano para cada ação do menu', () => {
    for (const action of ADD_ACTIONS) {
      expect(planAddAction(action).kind).toMatch(/navigate|pick-item/);
    }
  });
});
