let activeChatId = null;

export const setActiveChatId = (chatId) => {
  activeChatId = chatId || null;
};

export const getActiveChatId = () => activeChatId;


