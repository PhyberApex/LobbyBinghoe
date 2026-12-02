import { mount, flushPromises } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ref } from 'vue';
import BingoDetailsView from '../BingoDetailsView.vue';


const router = { push: vi.fn() }
vi.mock('vue-router', () => ({
  useRouter: () => router,
}))

const notify = vi.fn()
const dialog = vi.fn()
vi.mock('quasar', async (importOriginal) => ({
  ...(await importOriginal<typeof import('quasar')>()),
  useQuasar: () => ({ notify, dialog }),
}))

const makeCard = (selectedFirst = false) => ({
  episode: 'Test Episode',
  id: 'test-123',
  isLocal: true,
  bingoValues: Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 5 }, (_, c) => selectedFirst && r === 0 && c === 0),
  ),
  bingoFacts: Array.from({ length: 5 }, () => Array(5).fill('Test fact')),
})

// State of the mocked composable; reset in beforeEach so mocks are stable per test
let state: {
  loading: boolean
  bingoCard: ReturnType<typeof ref<ReturnType<typeof makeCard>>>
  fetchCard: ReturnType<typeof vi.fn>
  bingoFound: ReturnType<typeof ref<boolean>>
  lobbyHoeBingoFound: ReturnType<typeof ref<boolean>>
  removeCardFromStorage: ReturnType<typeof vi.fn>
}

const resetState = (overrides: Partial<typeof state> = {}) => {
  state = {
    loading: false,
    bingoCard: ref(makeCard()),
    fetchCard: vi.fn(),
    bingoFound: ref(false),
    lobbyHoeBingoFound: ref(false),
    removeCardFromStorage: vi.fn(),
    ...overrides,
  }
}

vi.mock('@/composables/useBingoCard', () => ({
  default: () => state,
}))

const mountView = () => mount(BingoDetailsView, { props: { id: 'test-123' } })

describe('BingoDetailsView.vue', () => {
  let wrapper: ReturnType<typeof mount>;

  beforeEach(() => {
    vi.clearAllMocks();
    resetState();
    wrapper = mountView();
  });

  it('renders the component correctly', () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.text()).toContain('Test Episode');
    expect(wrapper.text()).toContain('test-123');
  });

  it('creates a 5x5 grid of buttons', () => {
    expect(wrapper.findAll('.bingo-cell')).toHaveLength(25);
  });

  it('displays numbers 1-25 in the grid', () => {
    wrapper.findAll('.bingo-cell').forEach((button, index) => {
      expect(button.find('.cell-num').text()).toBe(`${index + 1}`);
    });
  });

  it('creates reference items list', () => {
    expect(wrapper.findAll('.legend-list .legend-item')).toHaveLength(25);
  });

  it('toggles field when clicking grid button', async () => {
    const button = wrapper.findAll('.bingo-cell')[0];
    if (!button) throw new Error('Button not found')
    await button.trigger('click');

    expect(state.bingoCard.value?.bingoValues[0]?.[0]).toBe(true);
  });

  it('toggles field when clicking reference item', async () => {
    const referenceItem = wrapper.findAll('.legend-list .legend-item')[0];
    if (!referenceItem) throw new Error('ReferenceItem not found')
    await referenceItem.trigger('click');

    expect(state.bingoCard.value?.bingoValues[0]?.[0]).toBe(true);
  });

  it('shows loading spinner when loading is true', async () => {
    resetState({ loading: true });
    const loadingWrapper = mountView();

    expect(loadingWrapper.find('.q-spinner').exists()).toBe(true);
  });

  it('removes card and navigates to home when remove button is clicked', async () => {
    dialog.mockReturnValue({ onOk: (cb: () => void) => cb() });
    await wrapper.find('.remove-btn').trigger('click');

    expect(dialog).toHaveBeenCalled();
    expect(state.removeCardFromStorage).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith('/');
  });

  it('displays error banner when error occurs', async () => {
    resetState({ fetchCard: vi.fn().mockRejectedValue(new Error('Test error')) });
    const errorWrapper = mountView();

    await flushPromises();
    expect(errorWrapper.find('.error-banner').exists()).toBe(true);
    expect(errorWrapper.text()).toContain('Test error');
    expect(errorWrapper.find('.error-retry-btn').exists()).toBe(true);
  });

  it('fetches new card data when id prop changes', async () => {
    await wrapper.setProps({ id: 'new-test-id' });

    expect(state.fetchCard).toHaveBeenCalledWith('new-test-id');
  });

  it('applies correct styling for selected fields', async () => {
    resetState({ bingoCard: ref(makeCard(true)) });
    const testWrapper = mountView();

    await testWrapper.vm.$nextTick();

    const selectedButton = testWrapper.findAll('.bingo-cell')[0];
    const selectedReference = testWrapper.findAll('.legend-list .legend-item')[0];
    const unselectedButton = testWrapper.findAll('.bingo-cell')[1];

    if (!selectedButton) throw new Error('Button not found')
    if (!selectedReference) throw new Error('SelectedReference not found')
    expect(selectedButton.classes()).toContain('bingo-cell--on');
    expect(selectedReference.classes()).toContain('legend-item--on');
    expect(unselectedButton?.classes()).not.toContain('bingo-cell--on');
  });

  it('shows bingo notification when bingo is found', async () => {
    resetState({ bingoFound: ref(true) });
    const testWrapper = mountView();

    expect(testWrapper.find('.win-chip').text()).toContain('BINGO!');
  });

  it('shows lobbyhoe-bingo notification when lobbyhoe bingo is found', async () => {
    resetState({ lobbyHoeBingoFound: ref(true) });
    const testWrapper = mountView();

    expect(testWrapper.find('.win-chip--super').text()).toContain('LobbyHoe-BINGO!');
  });
});
