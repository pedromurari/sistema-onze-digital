import { useRegisterActions } from 'kbar';
import { useTheme } from 'next-themes';

const useThemeSwitching = () => {
  const { theme, setTheme } = useTheme();

  const toggleDarkLight = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };


  const themeActions = [
    {
      id: 'toggleDarkLight',
      name: 'Alternar modo claro e escuro',
      shortcut: ['d', 'd'],
      section: 'Aparência',
      perform: toggleDarkLight
    },
    {
      id: 'setLightTheme',
      name: 'Usar modo claro',
      section: 'Aparência',
      perform: () => setTheme('light')
    },
    {
      id: 'setDarkTheme',
      name: 'Usar modo escuro',
      section: 'Aparência',
      perform: () => setTheme('dark')
    }
  ];

  useRegisterActions(themeActions, [theme]);
};

export default useThemeSwitching;
