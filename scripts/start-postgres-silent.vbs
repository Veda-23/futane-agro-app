Set WshShell = CreateObject("WScript.Shell")
WshShell.Run """C:\Users\Vedant\pgsql\bin\pg_ctl.exe"" -D ""C:\Users\Vedant\pgsql\data"" -l ""C:\Users\Vedant\pgsql\logfile.log"" start", 0, True
