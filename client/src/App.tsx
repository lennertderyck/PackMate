import { ipcRenderer } from 'electron';
import { FC } from 'react';

interface Props {};

const App: FC<Props> = () => {
  const addDirectory = async () => {
    const exportPath = await ipcRenderer.invoke('select-directory', 'export');
  }
  
  return (
    <>
      <button>Add directory</button>
    </>
  )
}

export default App;