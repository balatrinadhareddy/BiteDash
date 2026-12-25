FROM tomcat:10.1-jdk17-temurin AS build

WORKDIR /app

COPY src/ /app/src/
COPY webapp/ /app/webapp/

RUN mkdir -p /app/webapp/WEB-INF/classes \
    && find /app/src -name "*.java" > /tmp/sources.txt \
    && javac -encoding UTF-8 --release 17 \
       -cp "$CATALINA_HOME/lib/servlet-api.jar:/app/webapp/WEB-INF/lib/*" \
       -d /app/webapp/WEB-INF/classes @/tmp/sources.txt

FROM tomcat:10.1-jdk17-temurin

RUN rm -rf "$CATALINA_HOME/webapps/"*

COPY --from=build /app/webapp/ "$CATALINA_HOME/webapps/ROOT/"
COPY start.sh /usr/local/bin/start.sh

RUN chmod +x /usr/local/bin/start.sh

EXPOSE 8080

CMD ["/usr/local/bin/start.sh"]
